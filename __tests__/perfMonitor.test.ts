import {
  computePercentiles,
  markAppReady,
  markJsStart,
  resetPerfMonitorForTests,
} from '@/utils/perfMonitor';
import { useNavigationStore } from '@/store/useNavigationStore';

describe('perfMonitor utilities', () => {
  beforeEach(() => {
    resetPerfMonitorForTests();
  });

  test('computePercentiles handles empty and populated arrays accurately', () => {
    expect(computePercentiles([])).toEqual({
      count: 0,
      min: 0,
      p50: 0,
      p95: 0,
      max: 0,
      avg: 0,
    });

    const stats = computePercentiles([120, 40, 80, 200, 60, 100, 140, 160, 180, 20]);
    expect(stats.count).toBe(10);
    expect(stats.min).toBe(20);
    expect(stats.max).toBe(200);
    expect(stats.p50).toBe(100);
    expect(stats.p95).toBe(200);
    expect(stats.avg).toBe(110);
  });

  test('markJsStart and markAppReady record startup time once', () => {
    markJsStart();
    const first = markAppReady();
    const second = markAppReady();

    expect(typeof first).toBe('number');
    expect(first).toBeGreaterThanOrEqual(0);
    expect(second).toBeNull();
  });
});

describe('useNavigationStore telemetry', () => {
  beforeEach(() => {
    useNavigationStore.setState({
      currentScreen: undefined,
      previousScreen: undefined,
      transitionTime: 0,
      startTime: 0,
      jsStartupTime: 0,
      ttfdTime: 0,
      ttiTime: 0,
      transitionHistory: [],
    });
  });

  test('tracks jsStartupTime, TTFD, TTI, and caps history to 20 entries', () => {
    const store = useNavigationStore.getState();

    store.setJsStartupTime(142.6);
    expect(useNavigationStore.getState().jsStartupTime).toBe(143);

    store.setStartTransition();
    expect(useNavigationStore.getState().startTime).toBeGreaterThan(0);

    store.markFirstDraw('FlightRecorderScreen');
    const afterFirstDraw = useNavigationStore.getState();
    expect(afterFirstDraw.currentScreen).toBe('FlightRecorderScreen');
    expect(afterFirstDraw.ttfdTime).toBeGreaterThanOrEqual(0);
    expect(afterFirstDraw.startTime).toBeGreaterThan(0);

    store.markTransitionEnd('FlightRecorderScreen');
    const afterTransitionEnd = useNavigationStore.getState();
    expect(afterTransitionEnd.startTime).toBe(0);
    expect(afterTransitionEnd.ttiTime).toBeGreaterThanOrEqual(afterFirstDraw.ttfdTime);
    expect(afterTransitionEnd.transitionHistory).toHaveLength(1);
    expect(afterTransitionEnd.transitionHistory[0].screen).toBe('FlightRecorderScreen');

    for (let i = 0; i < 25; i += 1) {
      useNavigationStore.getState().setStartTransition();
      useNavigationStore.getState().markFirstDraw('HomeScreen');
      useNavigationStore.getState().markTransitionEnd('HomeScreen');
    }

    expect(useNavigationStore.getState().transitionHistory).toHaveLength(20);

    useNavigationStore.getState().clearTransitionHistory();
    expect(useNavigationStore.getState().transitionHistory).toHaveLength(0);
  });
});
