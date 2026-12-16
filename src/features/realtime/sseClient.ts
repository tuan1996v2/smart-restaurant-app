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

export interface SseSubscriptionOptions {
  token: string;
  channel: RealtimeChannel;
  onMessage: (message: RealtimeMessage) => void;
}

export const startSseSubscription = ({
  token,
  channel,
  onMessage,
}: SseSubscriptionOptions): (() => void) => {
  let stopped = false;
  let activeXhr: XMLHttpRequest | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let retryAttempt = 0;

  const clearTimers = () => {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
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

  const connect = () => {
    if (stopped) return;

    const url = `${BASE_URL}${ENDPOINTS.REALTIME.SUBSCRIBE}?channel=${encodeURIComponent(channel)}`;
    const xhr = new XMLHttpRequest();
    activeXhr = xhr;
    let processedLength = 0;
    let buffer = '';

    const processNewData = () => {
      if (stopped) return;
      const text = xhr.responseText || '';
      if (text.length <= processedLength) return;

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
    };

    xhr.open('GET', url, true);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('Accept', 'text/event-stream');
    xhr.setRequestHeader('Cache-Control', 'no-cache');

    xhr.onprogress = () => {
      processNewData();
    };

    xhr.onreadystatechange = () => {
      if (stopped) return;
      if (xhr.readyState === 3 || xhr.readyState === 4) {
        processNewData();
      }
      if (xhr.readyState === 4) {
        if (xhr.status === 401 || xhr.status === 403) {
          logger.debug('[SSE] Stopped due to auth status', xhr.status);
          return;
        }
        scheduleReconnect();
      }
    };

    xhr.onerror = () => {
      if (!stopped) {
        scheduleReconnect();
      }
    };

    xhr.send();
  };

  connect();

  return () => {
    stopped = true;
    clearTimers();
    if (activeXhr) {
      activeXhr.onreadystatechange = null;
      activeXhr.onprogress = null;
      activeXhr.onerror = null;
      activeXhr.abort();
      activeXhr = null;
    }
  };
};
