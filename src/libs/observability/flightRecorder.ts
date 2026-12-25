import { AppState, Platform } from 'react-native';
import { BUILD_VERSION, ENV } from '@/env';
import { publicStorage } from '@/storage/mmkv';
import type { Breadcrumb, CrashSummary, ObservabilityReporter, SessionRecord } from './types';

const CURRENT_SESSION_KEY = 'obs.session.current';
const LAST_SESSION_KEY = 'obs.session.last';
export const MAX_BREADCRUMBS = 100;
const PERSIST_DEBOUNCE_MS = 300;

let cachedCurrentSession: SessionRecord | null = null;
let persistTimer: ReturnType<typeof setTimeout> | null = null;
let hasPendingPersist = false;

const clearPersistTimer = (): void => {
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
};

const flushPendingSession = (): void => {
  clearPersistTimer();
  if (hasPendingPersist && cachedCurrentSession) {
    hasPendingPersist = false;
    publicStorage.setObject(CURRENT_SESSION_KEY, cachedCurrentSession);
  }
};

AppState?.addEventListener?.('change', nextState => {
  if (nextState !== 'active') {
    flushPendingSession();
  }
});

const createNewSession = (): SessionRecord => ({
  sessionId: `ses_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
  startedAt: Date.now(),
  appVersion: BUILD_VERSION || '1.0.0',
  env: ENV || 'development',
  platform: Platform.OS,
  crashed: false,
  breadcrumbs: [],
});

const persistCurrentSession = (session: SessionRecord): void => {
  clearPersistTimer();
  hasPendingPersist = false;
  cachedCurrentSession = session;
  publicStorage.setObject(CURRENT_SESSION_KEY, session);
};

const schedulePersistCurrentSession = (session: SessionRecord): void => {
  cachedCurrentSession = session;
  hasPendingPersist = true;
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    flushPendingSession();
  }, PERSIST_DEBOUNCE_MS);
};

const ensureCurrentSession = (): SessionRecord => {
  if (cachedCurrentSession) {
    return cachedCurrentSession;
  }
  const stored = publicStorage.getObject<SessionRecord>(CURRENT_SESSION_KEY);
  if (stored) {
    cachedCurrentSession = stored;
    return stored;
  }
  const fresh = createNewSession();
  persistCurrentSession(fresh);
  return fresh;
};

export const startFlightRecorderSession = (): SessionRecord => {
  flushPendingSession();
  const previous =
    cachedCurrentSession ?? publicStorage.getObject<SessionRecord>(CURRENT_SESSION_KEY);
  if (previous) {
    const archived: SessionRecord = {
      ...previous,
      endedAt: previous.endedAt ?? Date.now(),
    };
    publicStorage.setObject(LAST_SESSION_KEY, archived);
  }

  const next = createNewSession();
  persistCurrentSession(next);
  return next;
};

export const appendBreadcrumb = (crumb: Breadcrumb): void => {
  const current = ensureCurrentSession();
  const nextBreadcrumbs = [...current.breadcrumbs, crumb].slice(-MAX_BREADCRUMBS);
  schedulePersistCurrentSession({
    ...current,
    breadcrumbs: nextBreadcrumbs,
  });
};

export const recordSessionCrash = (summary: CrashSummary): void => {
  const current = ensureCurrentSession();
  const errorCrumb: Breadcrumb = {
    id: `err_${summary.timestamp}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: summary.timestamp,
    category: 'ERROR',
    level: 'error',
    message: `${summary.name}: ${summary.message}`,
    data: summary.screen
      ? { screen: summary.screen, isFatal: summary.isFatal }
      : { isFatal: summary.isFatal },
  };

  const nextBreadcrumbs = [...current.breadcrumbs, errorCrumb].slice(-MAX_BREADCRUMBS);
  persistCurrentSession({
    ...current,
    crashed: true,
    endedAt: summary.timestamp,
    lastCrash: summary,
    breadcrumbs: nextBreadcrumbs,
  });
};

export const getCurrentSession = (): SessionRecord | null =>
  cachedCurrentSession ?? publicStorage.getObject<SessionRecord>(CURRENT_SESSION_KEY);

export const getLastSession = (): SessionRecord | null =>
  publicStorage.getObject<SessionRecord>(LAST_SESSION_KEY);

export const clearFlightRecorder = (): void => {
  clearPersistTimer();
  hasPendingPersist = false;
  publicStorage.remove(LAST_SESSION_KEY);
  const fresh = createNewSession();
  persistCurrentSession(fresh);
};

export const resetFlightRecorderForTests = (): void => {
  clearPersistTimer();
  hasPendingPersist = false;
  cachedCurrentSession = null;
  publicStorage.remove(CURRENT_SESSION_KEY);
  publicStorage.remove(LAST_SESSION_KEY);
};

export const buildDiagnosticReport = (session: SessionRecord | null): string => {
  if (!session) {
    return JSON.stringify({ status: 'no_session_data' }, null, 2);
  }

  return JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      sessionId: session.sessionId,
      appVersion: session.appVersion,
      env: session.env,
      platform: session.platform,
      startedAt: new Date(session.startedAt).toISOString(),
      endedAt: session.endedAt ? new Date(session.endedAt).toISOString() : null,
      crashed: session.crashed,
      lastCrash: session.lastCrash ?? null,
      breadcrumbsCount: session.breadcrumbs.length,
      breadcrumbs: session.breadcrumbs,
    },
    null,
    2,
  );
};

export const createFlightRecorderReporter = (): ObservabilityReporter => ({
  name: 'LocalFlightRecorder',
  addBreadcrumb: crumb => {
    appendBreadcrumb(crumb);
  },
  captureError: (error, context, isFatal = false) => {
    recordSessionCrash({
      name: error.name || 'Error',
      message: error.message || 'Unknown error',
      stack: error.stack ? error.stack.slice(0, 1200) : undefined,
      componentStack:
        typeof context?.componentStack === 'string'
          ? context.componentStack.slice(0, 800)
          : undefined,
      screen: typeof context?.screen === 'string' ? context.screen : undefined,
      isFatal,
      timestamp: Date.now(),
    });
  },
});
