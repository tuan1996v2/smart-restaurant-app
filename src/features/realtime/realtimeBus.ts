import type { RealtimeEventName } from '@/api/types';

export interface RealtimeMessage {
  event: RealtimeEventName;
  payload: Record<string, unknown> | null;
  raw: string;
  receivedAt: number;
}

type RealtimeListener = (message: RealtimeMessage) => void;

const listeners = new Set<RealtimeListener>();

export const realtimeBus = {
  subscribe: (listener: RealtimeListener): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  emit: (message: RealtimeMessage): void => {
    listeners.forEach(listener => {
      try {
        listener(message);
      } catch {
        // Isolate listener failures from breaking other subscribers
      }
    });
  },
};
