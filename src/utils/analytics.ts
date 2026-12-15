import logger from './logger';

export type AnalyticsParams = Record<string, string | number | boolean | null | undefined>;

export interface AnalyticsProvider {
  trackScreen: (screenName: string, params?: AnalyticsParams) => void;
  trackEvent: (eventName: string, params?: AnalyticsParams) => void;
  setUserId?: (userId: string | null) => void;
  reset?: () => void;
}

let provider: AnalyticsProvider | null = null;

/**
 * Gắn provider Analytics thực tế khi triển khai dự án (Firebase Analytics, Mixpanel, Amplitude, PostHog...).
 * Ví dụ:
 *   setAnalyticsProvider({
 *     trackScreen: (name) => firebaseAnalytics.logScreenView({ screen_name: name }),
 *     trackEvent: (event, params) => firebaseAnalytics.logEvent(event, params),
 *   });
 */
export const setAnalyticsProvider = (nextProvider: AnalyticsProvider | null): void => {
  provider = nextProvider;
};

export const analytics = {
  trackScreen: (screenName: string, params?: AnalyticsParams): void => {
    logger.debug('[Analytics:Screen]', screenName, params ?? {});
    try {
      provider?.trackScreen(screenName, params);
    } catch (error) {
      logger.warn('[Analytics] trackScreen failed:', error);
    }
  },

  trackEvent: (eventName: string, params?: AnalyticsParams): void => {
    logger.debug('[Analytics:Event]', eventName, params ?? {});
    try {
      provider?.trackEvent(eventName, params);
    } catch (error) {
      logger.warn('[Analytics] trackEvent failed:', error);
    }
  },

  setUserId: (userId: string | null): void => {
    logger.debug('[Analytics:User]', userId ?? 'anonymous');
    try {
      provider?.setUserId?.(userId);
    } catch (error) {
      logger.warn('[Analytics] setUserId failed:', error);
    }
  },

  reset: (): void => {
    logger.debug('[Analytics:Reset]');
    try {
      provider?.reset?.();
    } catch (error) {
      logger.warn('[Analytics] reset failed:', error);
    }
  },
};

export default analytics;
