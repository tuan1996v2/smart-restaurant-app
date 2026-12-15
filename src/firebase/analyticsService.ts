import {
  getAnalytics,
  logEvent,
  logScreenView,
  resetAnalyticsData,
  setUserId,
  type Analytics,
} from '@react-native-firebase/analytics';
import { setAnalyticsProvider, type AnalyticsParams } from '@/utils/analytics';

const safeAnalytics = (): Analytics | null => {
  try {
    return getAnalytics();
  } catch {
    return null;
  }
};

const sanitizeEventName = (name: string): string =>
  name
    .trim()
    .replace(/[^a-zA-Z0-9_]/g, '_')
    .slice(0, 40) || 'custom_event';

const sanitizeParams = (params?: AnalyticsParams): Record<string, string | number | boolean> => {
  if (!params) return {};
  const cleaned: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned;
};

/**
 * Kết nối `@react-native-firebase/analytics` vào hệ thống `analytics` toàn cục của app.
 */
export const setupFirebaseAnalytics = (): void => {
  let instance: Analytics | null = null;
  const getInstance = (): Analytics | null => {
    if (!instance) {
      instance = safeAnalytics();
    }
    return instance;
  };

  setAnalyticsProvider({
    trackScreen: (screenName, params) => {
      const analyticsInstance = getInstance();
      if (!analyticsInstance) return;
      logScreenView(analyticsInstance, {
        screen_name: screenName,
        screen_class: screenName,
        ...sanitizeParams(params),
      }).catch(() => {});
    },
    trackEvent: (eventName, params) => {
      const analyticsInstance = getInstance();
      if (!analyticsInstance) return;
      Promise.resolve(
        logEvent(analyticsInstance, sanitizeEventName(eventName), sanitizeParams(params)),
      ).catch(() => {});
    },
    setUserId: userId => {
      const analyticsInstance = getInstance();
      if (!analyticsInstance) return;
      setUserId(analyticsInstance, userId).catch(() => {});
    },
    reset: () => {
      const analyticsInstance = getInstance();
      if (!analyticsInstance) return;
      resetAnalyticsData(analyticsInstance).catch(() => {});
    },
  });
};
