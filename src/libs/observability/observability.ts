import { AppState } from 'react-native';
import { setErrorReporter } from '@/utils/logger';
import { useNavigationStore } from '@/store/useNavigationStore';
import { createFlightRecorderReporter, startFlightRecorderSession } from './flightRecorder';
import { scrubRecord, scrubString } from './piiScrubber';
import {
  createCrashlyticsReporter,
  triggerCrashlyticsNativeCrash,
} from './reporters/crashlyticsReporter';
import analytics from '@/utils/analytics';
import type {
  Breadcrumb,
  BreadcrumbCategory,
  BreadcrumbLevel,
  ObservabilityReporter,
  ObservabilityUser,
} from './types';

type GlobalErrorHandler = (error: Error, isFatal?: boolean) => void;

type ErrorUtilsLike = {
  getGlobalHandler?: () => GlobalErrorHandler;
  setGlobalHandler?: (handler: GlobalErrorHandler) => void;
};

const getErrorUtils = (): ErrorUtilsLike | undefined =>
  (globalThis as { ErrorUtils?: ErrorUtilsLike }).ErrorUtils;

const normalizeError = (error: unknown): Error => {
  if (error instanceof Error) {
    return error;
  }
  if (typeof error === 'string') {
    return new Error(error);
  }
  try {
    return new Error(JSON.stringify(error));
  } catch {
    return new Error('Unknown non-Error exception');
  }
};

class ObservabilityHub {
  private reporters: ObservabilityReporter[] = [
    createFlightRecorderReporter(),
    createCrashlyticsReporter(),
  ];

  private initialized = false;

  registerReporter(reporter: ObservabilityReporter): void {
    if (this.reporters.some(r => r.name === reporter.name)) {
      return;
    }
    this.reporters.push(reporter);
    if (this.initialized) {
      reporter.init?.();
    }
  }

  init(): () => void {
    if (this.initialized) {
      return () => {};
    }
    this.initialized = true;

    startFlightRecorderSession();

    for (const reporter of this.reporters) {
      try {
        reporter.init?.();
      } catch {
        // Keep other reporters alive
      }
    }

    setErrorReporter((error, context) => {
      this.captureError(error, context, false);
    });

    const errorUtils = getErrorUtils();
    const previousHandler = errorUtils?.getGlobalHandler?.();
    if (errorUtils?.setGlobalHandler) {
      errorUtils.setGlobalHandler((error: Error, isFatal?: boolean) => {
        this.captureError(error, { source: 'GlobalErrorHandler' }, Boolean(isFatal));
        previousHandler?.(error, isFatal);
      });
    }

    let lastAppState: string = AppState.currentState || 'unknown';
    const appStateSubscription = AppState.addEventListener('change', nextState => {
      if (nextState !== lastAppState) {
        this.addBreadcrumb('LIFECYCLE', `AppState: ${lastAppState} -> ${nextState}`, {
          from: lastAppState,
          to: nextState,
        });
        lastAppState = nextState;
      }
    });

    const memorySubscription = AppState.addEventListener('memoryWarning', () => {
      this.addBreadcrumb('LIFECYCLE', 'OS Memory Warning received', undefined, 'warn');
    });

    this.addBreadcrumb('SYSTEM', 'Observability session started');

    return () => {
      this.initialized = false;
      setErrorReporter(null);
      if (previousHandler && errorUtils?.setGlobalHandler) {
        errorUtils.setGlobalHandler(previousHandler);
      }
      appStateSubscription.remove();
      memorySubscription.remove();
    };
  }

  setUser(user: ObservabilityUser | null): void {
    for (const reporter of this.reporters) {
      try {
        reporter.setUser?.(user);
      } catch {
        // Ignore reporter errors
      }
    }
  }

  clearUser(): void {
    this.setUser(null);
  }

  setAttribute(key: string, value: string): void {
    for (const reporter of this.reporters) {
      try {
        reporter.setAttribute?.(key, value);
      } catch {
        // Ignore reporter errors
      }
    }
  }

  addBreadcrumb(
    category: BreadcrumbCategory,
    message: string,
    data?: Record<string, unknown>,
    level: BreadcrumbLevel = 'info',
  ): void {
    const crumb: Breadcrumb = {
      id: `bc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      category,
      level,
      message: scrubString(message),
      data: scrubRecord(data),
    };

    for (const reporter of this.reporters) {
      try {
        reporter.addBreadcrumb?.(crumb);
      } catch {
        // Ignore reporter errors
      }
    }
  }

  captureError(error: unknown, context?: Record<string, unknown>, isFatal = false): void {
    const normalized = normalizeError(error);
    const currentScreen = useNavigationStore.getState().currentScreen;
    const mergedContext = scrubRecord({
      ...context,
      ...(currentScreen && !context?.screen ? { screen: String(currentScreen) } : {}),
    });

    for (const reporter of this.reporters) {
      try {
        reporter.captureError?.(normalized, mergedContext, isFatal);
      } catch {
        // Ignore reporter errors
      }
    }
  }

  testNonFatalError(): void {
    const testError = new Error('Simulated non-fatal error for Observability verification');
    this.addBreadcrumb('ACTION', 'Triggered diagnostic test error');
    analytics.trackEvent('debug_crash_triggered', { crash_type: 'non_fatal' });
    this.captureError(testError, { source: 'CrashTestButton' }, false);
  }

  triggerNativeCrash(): void {
    this.addBreadcrumb('ACTION', 'Triggered simulated Native Crash', undefined, 'error');
    analytics.trackEvent('debug_crash_triggered', { crash_type: 'native' });
    this.captureError(
      new Error('Simulated Native Crash (CrashTestFloatingButton)'),
      { source: 'CrashTestFloatingButton' },
      true,
    );
    setTimeout(() => {
      triggerCrashlyticsNativeCrash();
    }, 150);
  }

  triggerJsFatalCrash(): void {
    this.addBreadcrumb('ACTION', 'Triggered simulated JS Fatal Crash', undefined, 'error');
    analytics.trackEvent('debug_crash_triggered', { crash_type: 'js_fatal' });
    setTimeout(() => {
      throw new Error('Simulated JS Fatal Crash (CrashTestFloatingButton)');
    }, 50);
  }
}

export const observability = new ObservabilityHub();
