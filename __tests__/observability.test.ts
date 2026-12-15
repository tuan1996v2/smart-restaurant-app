import * as crashlytics from '@react-native-firebase/crashlytics';
import {
  buildDiagnosticReport,
  clearFlightRecorder,
  createSentryReporter,
  getCurrentSession,
  getLastSession,
  MAX_BREADCRUMBS,
  observability,
  resetFlightRecorderForTests,
  scrubSensitiveData,
  scrubString,
} from '@/libs/observability';

describe('PII Scrubber', () => {
  test('redacts sensitive keys, Bearer tokens, and handles circular references', () => {
    const circular: Record<string, unknown> = {
      username: 'tuan',
      password: 'super-secret-password',
      nested: {
        accessToken: 'abc-123',
        authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.payload.sig',
        safeField: 'ok',
      },
    };
    circular.self = circular;

    const scrubbed = scrubSensitiveData(circular) as Record<string, unknown>;
    expect(scrubbed.username).toBe('tuan');
    expect(scrubbed.password).toBe('[REDACTED]');
    expect(scrubbed.self).toBe('[Circular]');

    const nested = scrubbed.nested as Record<string, unknown>;
    expect(nested.accessToken).toBe('[REDACTED]');
    expect(nested.authorization).toBe('[REDACTED]');
    expect(nested.safeField).toBe('ok');

    expect(scrubString('Header Bearer secretToken123 here')).toBe('Header Bearer [REDACTED] here');
  });
});

describe('Local Flight Recorder & Observability Hub', () => {
  let teardown: (() => void) | null = null;

  beforeEach(() => {
    jest.clearAllMocks();
    resetFlightRecorderForTests();
  });

  afterEach(() => {
    teardown?.();
    teardown = null;
  });

  test('archives previous session, caps ring buffer at 100 breadcrumbs, and records crash', () => {
    teardown = observability.init();
    const firstSession = getCurrentSession();
    expect(firstSession).not.toBeNull();

    for (let i = 0; i < MAX_BREADCRUMBS + 15; i += 1) {
      observability.addBreadcrumb('ACTION', `Tap item ${i}`, {
        password: 'leak',
        index: i,
      });
    }

    const updated = getCurrentSession();
    expect(updated?.breadcrumbs).toHaveLength(MAX_BREADCRUMBS);
    const lastCrumb = updated?.breadcrumbs[updated.breadcrumbs.length - 1];
    expect(lastCrumb?.data?.password).toBe('[REDACTED]');

    observability.captureError(new Error('Checkout crashed'), { screen: 'CartScreen' }, true);

    const crashedSession = getCurrentSession();
    expect(crashedSession?.crashed).toBe(true);
    expect(crashedSession?.lastCrash?.message).toBe('Checkout crashed');
    expect(crashedSession?.lastCrash?.screen).toBe('CartScreen');
    expect(crashlytics.recordError).toHaveBeenCalled();

    // Restart session -> previous crashed session moves to lastSession
    teardown();
    teardown = observability.init();

    const archivedLast = getLastSession();
    expect(archivedLast?.sessionId).toBe(firstSession?.sessionId);
    expect(archivedLast?.crashed).toBe(true);

    const reportJson = JSON.parse(buildDiagnosticReport(archivedLast)) as Record<string, unknown>;
    expect(reportJson.crashed).toBe(true);

    clearFlightRecorder();
    expect(getLastSession()).toBeNull();
  });

  test('forwards user, breadcrumbs, and errors to Sentry pluggable adapter', () => {
    const mockSentry = {
      setUser: jest.fn(),
      setTag: jest.fn(),
      addBreadcrumb: jest.fn(),
      captureException: jest.fn(),
    };

    observability.registerReporter(createSentryReporter(mockSentry));
    teardown = observability.init();

    observability.setUser({ id: 'usr_101' });
    expect(mockSentry.setUser).toHaveBeenCalledWith({ id: 'usr_101' });
    expect(crashlytics.setUserId).toHaveBeenCalledWith(expect.anything(), 'usr_101');

    observability.addBreadcrumb('NAV', 'Screen -> HomeScreen');
    expect(mockSentry.addBreadcrumb).toHaveBeenCalledWith(
      expect.objectContaining({
        category: 'NAV',
        message: 'Screen -> HomeScreen',
      }),
    );

    observability.captureError(new Error('API timeout'), { source: 'test' }, false);
    expect(mockSentry.captureException).toHaveBeenCalled();
  });
});
