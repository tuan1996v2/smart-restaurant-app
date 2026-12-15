/**
 * Centralized Logger — chỉ ghi log ở môi trường __DEV__.
 * Trong bản Production, console.log bị loại bỏ hoàn toàn ở compile-time (babel-plugin-transform-remove-console)
 * và có sẵn điểm móc nối tới Sentry / Firebase Crashlytics cho `logger.error`.
 */
type ErrorReporter = (error: unknown, context?: Record<string, unknown>) => void;

let externalErrorReporter: ErrorReporter | null = null;

export const setErrorReporter = (reporter: ErrorReporter | null): void => {
  externalErrorReporter = reporter;
};

export const logger = {
  debug: (...args: unknown[]): void => {
    if (__DEV__) {
      console.log(...args);
    }
  },
  info: (...args: unknown[]): void => {
    if (__DEV__) {
      console.info(...args);
    }
  },
  warn: (...args: unknown[]): void => {
    if (__DEV__) {
      console.warn(...args);
    }
  },
  error: (message: string, error?: unknown, context?: Record<string, unknown>): void => {
    if (__DEV__) {
      console.error(message, error, context);
    }
    if (externalErrorReporter) {
      externalErrorReporter(error ?? new Error(message), { message, ...context });
    }
  },
};

export default logger;
