export type BreadcrumbCategory = 'NAV' | 'API' | 'ACTION' | 'LIFECYCLE' | 'ERROR' | 'SYSTEM';

export type BreadcrumbLevel = 'info' | 'warn' | 'error';

export interface Breadcrumb {
  id: string;
  timestamp: number;
  category: BreadcrumbCategory;
  level: BreadcrumbLevel;
  message: string;
  data?: Record<string, unknown>;
}

export interface CrashSummary {
  name: string;
  message: string;
  stack?: string;
  componentStack?: string;
  screen?: string;
  isFatal: boolean;
  timestamp: number;
}

export interface SessionRecord {
  sessionId: string;
  startedAt: number;
  endedAt?: number;
  appVersion: string;
  env: string;
  platform: string;
  crashed: boolean;
  lastCrash?: CrashSummary;
  breadcrumbs: Breadcrumb[];
}

export interface ObservabilityUser {
  id: string;
  name?: string;
}

export interface ObservabilityReporter {
  name: string;
  init?: () => void;
  setUser?: (user: ObservabilityUser | null) => void;
  addBreadcrumb?: (crumb: Breadcrumb) => void;
  captureError?: (error: Error, context?: Record<string, unknown>, isFatal?: boolean) => void;
  setAttribute?: (key: string, value: string) => void;
}
