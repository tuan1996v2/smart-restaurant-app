export interface TransitionMetric {
  screen: string;
  ttfdMs: number;
  ttiMs: number;
  timestamp: number;
}

export interface PercentileStats {
  count: number;
  min: number;
  p50: number;
  p95: number;
  max: number;
  avg: number;
}

let jsStartTimestamp = 0;
let appReadyRecorded = false;

export const markJsStart = (): void => {
  if (jsStartTimestamp === 0) {
    jsStartTimestamp = performance.now();
  }
};

export const markAppReady = (): number | null => {
  if (appReadyRecorded) {
    return null;
  }
  appReadyRecorded = true;
  if (jsStartTimestamp <= 0) {
    return 0;
  }
  return Math.max(0, Math.round(performance.now() - jsStartTimestamp));
};

export const resetPerfMonitorForTests = (): void => {
  jsStartTimestamp = 0;
  appReadyRecorded = false;
};

export const computePercentiles = (values: number[]): PercentileStats => {
  if (values.length === 0) {
    return { count: 0, min: 0, p50: 0, p95: 0, max: 0, avg: 0 };
  }

  const sorted = [...values].sort((a, b) => a - b);
  const count = sorted.length;
  const sum = sorted.reduce((acc, val) => acc + val, 0);

  const p50Index = Math.floor(0.5 * (count - 1));
  const p95Index = Math.min(count - 1, Math.ceil(0.95 * count) - 1);

  return {
    count,
    min: sorted[0],
    p50: sorted[p50Index],
    p95: sorted[p95Index],
    max: sorted[count - 1],
    avg: Math.round(sum / count),
  };
};
