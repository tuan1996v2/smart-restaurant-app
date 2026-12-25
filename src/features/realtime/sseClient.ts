import { BASE_URL } from '@/env';
import { ENDPOINTS } from '@/api/endpoints';
import type { RealtimeChannel, RealtimeEventName, Role } from '@/api/types';
import logger from '@/utils/logger';
import type { RealtimeMessage } from './realtimeBus';

const SUPPORTED_EVENTS = new Set<RealtimeEventName>([
  'CONNECTED',
  'ORDER_CREATED',
  'ORDER_ITEM_ADDED',
  'ORDER_ITEM_CANCELLED',
  'ORDER_CANCELLED',
  'PAYMENT_REQUESTED',
  'PAYMENT_COMPLETED',
]);

export const resolveChannelForRole = (role?: Role | null): RealtimeChannel | null => {
  switch (role) {
    case 'CHEF':
      return 'KITCHEN';
    case 'CASHIER':
      return 'CASHIER';
    case 'WAITER':
    case 'MANAGER':
    case 'ADMIN':
      return 'ALL';
    default:
      return null;
  }
};

export const parseSseFrame = (frame: string): RealtimeMessage | null => {
  const lines = frame.split('\n');
  let eventName = 'message';
  const dataLines: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (!line || line.startsWith(':')) continue;
    if (line.startsWith('event:')) {
      eventName = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trimStart());
    }
  }

  if (dataLines.length === 0 && eventName === 'message') {
    return null;
  }

  const normalizedEvent = eventName.trim().toUpperCase() as RealtimeEventName;
  if (!SUPPORTED_EVENTS.has(normalizedEvent)) {
    return null;
  }

  const raw = dataLines.join('\n');
  let payload: Record<string, unknown> | null = null;
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        payload = parsed as Record<string, unknown>;
      }
    } catch {
      payload = null;
    }
  }

  return {
    event: normalizedEvent,
    payload,
    raw,
    receivedAt: Date.now(),
  };
};

const MAX_SSE_RESPONSE_CHARS = 256 * 1024;
const MAX_FRAME_BUFFER_CHARS = 64 * 1024;
const SSE_WATCHDOG_TIMEOUT_MS = 60_000;

export interface SseSubscriptionOptions {
  token: string;
  channel: RealtimeChannel;
  onMessage: (message: RealtimeMessage) => void;
  onUnauthorized?: () => void;
}

export const startSseSubscription = ({
  token,
  channel,
  onMessage,
  onUnauthorized,
}: SseSubscriptionOptions): (() => void) => {
  let stopped = false;
  let activeXhr: XMLHttpRequest | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let watchdogTimer: ReturnType<typeof setTimeout> | null = null;
  let retryAttempt = 0;

  const clearTimers = () => {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (watchdogTimer) {
      clearTimeout(watchdogTimer);
      watchdogTimer = null;
    }
  };

  const abortActiveXhr = () => {
    if (activeXhr) {
      const xhr = activeXhr;
      activeXhr = null;
      xhr.onreadystatechange = null;
      xhr.onprogress = null;
      xhr.onerror = null;
      xhr.abort();
    }
  };

  const scheduleReconnect = () => {
    if (stopped) return;
    clearTimers();
    const delayMs = Math.min(15000, 2000 * Math.pow(2, retryAttempt));
    retryAttempt = Math.min(retryAttempt + 1, 4);
    reconnectTimer = setTimeout(() => {
      if (!stopped) connect();
    }, delayMs);
  };

  const resetWatchdog = () => {
    if (stopped) return;
    if (watchdogTimer) {
      clearTimeout(watchdogTimer);
    }
    watchdogTimer = setTimeout(() => {
      if (stopped) return;
      logger.debug('[SSE] Watchdog timeout, reconnecting...');
      abortActiveXhr();
      scheduleReconnect();
    }, SSE_WATCHDOG_TIMEOUT_MS);
  };

  const connect = () => {
    if (stopped) return;
    clearTimers();
    abortActiveXhr();

    const url = `${BASE_URL}${ENDPOINTS.REALTIME.SUBSCRIBE}?channel=${encodeURIComponent(channel)}`;
    const xhr = new XMLHttpRequest();
    activeXhr = xhr;
    let processedLength = 0;
    let buffer = '';

    const rotateConnection = () => {
      if (stopped || activeXhr !== xhr) return;
      clearTimers();
      abortActiveXhr();
      retryAttempt = 0;
      connect();
    };

    const processNewData = () => {
      if (stopped || activeXhr !== xhr) return;
      const text = xhr.responseText || '';
      if (text.length <= processedLength) return;

      resetWatchdog();
      const delta = text.slice(processedLength);
      processedLength = text.length;
      buffer += delta.replace(/\r\n/g, '\n');

      let separatorIndex = buffer.indexOf('\n\n');
      while (separatorIndex !== -1) {
        const frame = buffer.slice(0, separatorIndex);
        buffer = buffer.slice(separatorIndex + 2);
        const message = parseSseFrame(frame);
        if (message) {
          if (message.event === 'CONNECTED') {
            retryAttempt = 0;
          }
          onMessage(message);
        }
        separatorIndex = buffer.indexOf('\n\n');
      }

      if (buffer.length > MAX_FRAME_BUFFER_CHARS) {
        logger.debug('[SSE] Frame buffer exceeded limit, rotating connection');
        buffer = '';
        rotateConnection();
        return;
      }

      // Rotate XHR periodically so RN's accumulated responseText doesn't leak unbounded RAM.
      if (buffer.length === 0 && processedLength >= MAX_SSE_RESPONSE_CHARS) {
        logger.debug('[SSE] Rotating stream to release responseText buffer');
        rotateConnection();
      }
    };

    xhr.open('GET', url, true);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('Accept', 'text/event-stream');
    xhr.setRequestHeader('Cache-Control', 'no-cache');

    xhr.onprogress = () => {
      processNewData();
    };

    xhr.onreadystatechange = () => {
      if (stopped || activeXhr !== xhr) return;
      if (xhr.readyState === 3 || xhr.readyState === 4) {
        processNewData();
      }
      if (xhr.readyState === 4 && activeXhr === xhr) {
        clearTimers();
        if (xhr.status === 401) {
          logger.debug('[SSE] Stopped due to 401 auth status');
          onUnauthorized?.();
          return;
        }
        if (xhr.status === 403) {
          logger.debug('[SSE] Stopped due to 403 auth status');
          return;
        }
        scheduleReconnect();
      }
    };

    xhr.onerror = () => {
      if (!stopped && activeXhr === xhr) {
        scheduleReconnect();
      }
    };

    resetWatchdog();
    xhr.send();
  };

  connect();

  return () => {
    stopped = true;
    clearTimers();
    abortActiveXhr();
  };
};
