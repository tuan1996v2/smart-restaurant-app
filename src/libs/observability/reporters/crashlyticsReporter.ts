import {
  crash,
  getCrashlytics,
  log,
  recordError,
  setAttribute,
  setCrashlyticsCollectionEnabled,
  setUserId,
  type Crashlytics,
} from '@react-native-firebase/crashlytics';
import type { ObservabilityReporter } from '../types';

const MAX_LOG_DATA_LENGTH = 220;

const safeCrashlytics = (): Crashlytics | null => {
  try {
    return getCrashlytics();
  } catch {
    return null;
  }
};

export const triggerCrashlyticsNativeCrash = (): void => {
  const crashlytics = safeCrashlytics();
  if (!crashlytics) return;
  try {
    log(crashlytics, '[ACTION] Triggering native Crashlytics crash via CrashTestFloatingButton');
    crash(crashlytics);
  } catch {
    // Ignore in unsupported test environments
  }
};

export const createCrashlyticsReporter = (): ObservabilityReporter => {
  let instance: Crashlytics | null = null;

  const getInstance = (): Crashlytics | null => {
    if (!instance) {
      instance = safeCrashlytics();
    }
    return instance;
  };

  return {
    name: 'FirebaseCrashlytics',
    init: () => {
      const crashlytics = getInstance();
      if (!crashlytics) return;
      try {
        setCrashlyticsCollectionEnabled(crashlytics, !__DEV__).catch(() => {});
      } catch {
        // Ignore in unsupported test environments
      }
    },
    setUser: user => {
      const crashlytics = getInstance();
      if (!crashlytics) return;
      try {
        setUserId(crashlytics, user ? user.id : '').catch(() => {});
      } catch {
        // Ignore in unsupported test environments
      }
    },
    setAttribute: (key, value) => {
      const crashlytics = getInstance();
      if (!crashlytics) return;
      try {
        setAttribute(crashlytics, key, value).catch(() => {});
      } catch {
        // Ignore in unsupported test environments
      }
    },
    addBreadcrumb: crumb => {
      const crashlytics = getInstance();
      if (!crashlytics) return;
      try {
        let suffix = '';
        if (crumb.data) {
          const serialized = JSON.stringify(crumb.data);
          suffix =
            serialized.length > MAX_LOG_DATA_LENGTH
              ? ` ${serialized.slice(0, MAX_LOG_DATA_LENGTH)}...`
              : ` ${serialized}`;
        }
        log(crashlytics, `[${crumb.category}] ${crumb.message}${suffix}`);
      } catch {
        // Ignore in unsupported test environments
      }
    },
    captureError: (error, context, isFatal = false) => {
      const crashlytics = getInstance();
      if (!crashlytics) return;
      try {
        setAttribute(crashlytics, 'is_fatal', String(isFatal)).catch(() => {});
        if (typeof context?.screen === 'string') {
          setAttribute(crashlytics, 'screen', context.screen).catch(() => {});
        }
        if (typeof context?.source === 'string') {
          setAttribute(crashlytics, 'error_source', context.source).catch(() => {});
        }
        log(crashlytics, `[ERROR] ${error.name}: ${error.message}`);
        recordError(crashlytics, error);
      } catch {
        // Ignore in unsupported test environments
      }
    },
  };
};
