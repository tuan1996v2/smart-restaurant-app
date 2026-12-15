import type { ObservabilityReporter } from '../types';

export interface SentryLikeClient {
  setUser: (user: { id: string } | null) => void;
  setTag?: (key: string, value: string) => void;
  addBreadcrumb: (breadcrumb: {
    category: string;
    message: string;
    level: 'info' | 'warning' | 'error';
    data?: Record<string, unknown>;
    timestamp?: number;
  }) => void;
  captureException: (
    exception: unknown,
    hint?: { contexts?: Record<string, Record<string, unknown>> },
  ) => void;
}

/**
 * Pluggable Sentry adapter.
 * Teams using `@sentry/react-native` can pass `Sentry` to `observability.registerReporter(createSentryReporter(Sentry))`
 * without modifying any instrumentation code across the app.
 */
export const createSentryReporter = (client: SentryLikeClient): ObservabilityReporter => ({
  name: 'Sentry',
  setUser: user => {
    client.setUser(user ? { id: user.id } : null);
  },
  setAttribute: (key, value) => {
    client.setTag?.(key, value);
  },
  addBreadcrumb: crumb => {
    client.addBreadcrumb({
      category: crumb.category,
      message: crumb.message,
      level: crumb.level === 'warn' ? 'warning' : crumb.level,
      data: crumb.data,
      timestamp: crumb.timestamp / 1000,
    });
  },
  captureError: (error, context, isFatal = false) => {
    client.captureException(error, {
      contexts: {
        app_context: {
          ...context,
          isFatal,
        },
      },
    });
  },
});
