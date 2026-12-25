import { useCallback, useEffect, useRef } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import type { RealtimeEventName } from '@/api/types';
import { realtimeBus, type RealtimeMessage } from './realtimeBus';

/**
 * Subscribe to relevant SSE events only while the screen is focused,
 * preventing unnecessary background reloads on inactive stack screens.
 */
export const useRealtimeReload = (
  events: readonly RealtimeEventName[],
  onEvent: (message: RealtimeMessage) => void,
  debounceMs = 250,
) => {
  const onEventRef = useRef(onEvent);
  const eventsRef = useRef(events);
  onEventRef.current = onEvent;
  eventsRef.current = events;

  const isFocusedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestMessageRef = useRef<RealtimeMessage | null>(null);

  const clearPendingTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    latestMessageRef.current = null;
  }, []);

  useFocusEffect(
    useCallback(() => {
      isFocusedRef.current = true;
      return () => {
        isFocusedRef.current = false;
        clearPendingTimer();
      };
    }, [clearPendingTimer]),
  );

  useEffect(() => {
    const unsubscribe = realtimeBus.subscribe(message => {
      if (!isFocusedRef.current) return;
      if (!eventsRef.current.includes(message.event)) return;

      if (debounceMs <= 0) {
        onEventRef.current(message);
        return;
      }

      latestMessageRef.current = message;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        const latest = latestMessageRef.current;
        latestMessageRef.current = null;
        if (isFocusedRef.current && latest) {
          onEventRef.current(latest);
        }
      }, debounceMs);
    });
    return () => {
      unsubscribe();
      clearPendingTimer();
    };
  }, [clearPendingTimer, debounceMs]);
};
