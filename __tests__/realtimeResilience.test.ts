import { startSseSubscription } from '@/features/realtime/sseClient';
import {
  appendBreadcrumb,
  getCurrentSession,
  recordSessionCrash,
  resetFlightRecorderForTests,
} from '@/libs/observability/flightRecorder';
import { publicStorage } from '@/storage/mmkv';

class FakeXMLHttpRequest {
  static instances: FakeXMLHttpRequest[] = [];
  readyState = 0;
  status = 0;
  responseText = '';
  headers: Record<string, string> = {};
  url = '';
  method = '';
  aborted = false;
  onprogress: (() => void) | null = null;
  onreadystatechange: (() => void) | null = null;
  onerror: (() => void) | null = null;

  constructor() {
    FakeXMLHttpRequest.instances.push(this);
  }

  open(method: string, url: string) {
    this.method = method;
    this.url = url;
    this.readyState = 1;
  }

  setRequestHeader(key: string, value: string) {
    this.headers[key] = value;
  }

  send() {
    this.readyState = 2;
  }

  abort() {
    this.aborted = true;
  }

  emitChunk(chunk: string) {
    this.readyState = 3;
    this.responseText += chunk;
    this.onprogress?.();
  }

  emitDone(status: number) {
    this.readyState = 4;
    this.status = status;
    this.onreadystatechange?.();
  }
}

describe('SSE subscription resilience', () => {
  const OriginalXHR = global.XMLHttpRequest;

  beforeEach(() => {
    jest.useFakeTimers();
    FakeXMLHttpRequest.instances = [];
    (global as unknown as { XMLHttpRequest: typeof FakeXMLHttpRequest }).XMLHttpRequest =
      FakeXMLHttpRequest;
  });

  afterEach(() => {
    jest.useRealTimers();
    (global as unknown as { XMLHttpRequest: typeof XMLHttpRequest }).XMLHttpRequest = OriginalXHR;
  });

  it('rotates XHR connection once responseText exceeds 256 KB', () => {
    const onMessage = jest.fn();
    const stop = startSseSubscription({ token: 'tok', channel: 'ALL', onMessage });

    expect(FakeXMLHttpRequest.instances).toHaveLength(1);
    const first = FakeXMLHttpRequest.instances[0];

    first.emitChunk(`: ${'x'.repeat(256 * 1024)}\n\n`);
    expect(first.aborted).toBe(true);
    expect(FakeXMLHttpRequest.instances).toHaveLength(2);

    stop();
  });

  it('reconnects after 60s watchdog timeout when stream goes silent', () => {
    const stop = startSseSubscription({
      token: 'tok',
      channel: 'KITCHEN',
      onMessage: jest.fn(),
    });

    const first = FakeXMLHttpRequest.instances[0];
    jest.advanceTimersByTime(60_000);
    expect(first.aborted).toBe(true);

    jest.advanceTimersByTime(2_000);
    expect(FakeXMLHttpRequest.instances).toHaveLength(2);

    stop();
  });

  it('calls onUnauthorized and does not retry on HTTP 401', () => {
    const onUnauthorized = jest.fn();
    const stop = startSseSubscription({
      token: 'expired',
      channel: 'CASHIER',
      onMessage: jest.fn(),
      onUnauthorized,
    });

    FakeXMLHttpRequest.instances[0].emitDone(401);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(30_000);
    expect(FakeXMLHttpRequest.instances).toHaveLength(1);

    stop();
  });

  it('stops cleanly on HTTP 403 without reconnecting', () => {
    const onUnauthorized = jest.fn();
    const stop = startSseSubscription({
      token: 'tok',
      channel: 'ALL',
      onMessage: jest.fn(),
      onUnauthorized,
    });

    FakeXMLHttpRequest.instances[0].emitDone(403);
    expect(onUnauthorized).not.toHaveBeenCalled();

    jest.advanceTimersByTime(30_000);
    expect(FakeXMLHttpRequest.instances).toHaveLength(1);

    stop();
  });
});

describe('flightRecorder debounced MMKV persistence', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    resetFlightRecorderForTests();
  });

  afterEach(() => {
    jest.useRealTimers();
    resetFlightRecorderForTests();
  });

  it('coalesces rapid breadcrumb appends into a single MMKV write', () => {
    // Prime session so initial creation write isn't counted
    appendBreadcrumb({
      id: 'init',
      timestamp: 1,
      category: 'SYSTEM',
      level: 'info',
      message: 'init',
    });
    jest.advanceTimersByTime(300);

    const spy = jest.spyOn(publicStorage, 'setObject');

    for (let i = 0; i < 5; i += 1) {
      appendBreadcrumb({
        id: `c_${i}`,
        timestamp: 2 + i,
        category: 'NAV',
        level: 'info',
        message: `Screen ${i}`,
      });
    }

    // Updated immediately in memory, not yet flushed to MMKV
    expect(getCurrentSession()?.breadcrumbs).toHaveLength(6);
    expect(spy).not.toHaveBeenCalled();

    jest.advanceTimersByTime(300);
    expect(spy).toHaveBeenCalledTimes(1);

    spy.mockRestore();
  });

  it('flushes immediately to MMKV when recording a crash', () => {
    appendBreadcrumb({
      id: 'c_1',
      timestamp: 10,
      category: 'API',
      level: 'info',
      message: 'GET /orders',
    });
    const spy = jest.spyOn(publicStorage, 'setObject');

    recordSessionCrash({
      name: 'Error',
      message: 'boom',
      isFatal: true,
      timestamp: 20,
    });

    expect(spy).toHaveBeenCalledTimes(1);
    const saved =
      publicStorage.getObject<ReturnType<typeof getCurrentSession>>('obs.session.current');
    expect(saved?.crashed).toBe(true);
    expect(saved?.breadcrumbs.some(b => b.category === 'ERROR')).toBe(true);

    spy.mockRestore();
  });
});
