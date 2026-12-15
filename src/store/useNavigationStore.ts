import { create } from 'zustand';
import type { ScreenName } from '@/navigation/types';
import logger from '@/utils/logger';
import type { TransitionMetric } from '@/utils/perfMonitor';

const MAX_HISTORY_LENGTH = 20;

interface NavigationState {
  currentScreen: ScreenName | undefined;
  previousScreen: ScreenName | undefined;
  transitionTime: number;
  startTime: number;
  jsStartupTime: number;
  ttfdTime: number;
  ttiTime: number;
  transitionHistory: TransitionMetric[];

  setStartTransition: () => void;
  setEndTransition: (screenName: ScreenName) => void;
  setCurrentScreen: (screenName: ScreenName) => void;
  setJsStartupTime: (ms: number) => void;
  markFirstDraw: (screenName: ScreenName) => void;
  markTransitionEnd: (screenName: ScreenName) => void;
  clearTransitionHistory: () => void;
}

export const useNavigationStore = create<NavigationState>(set => ({
  currentScreen: undefined,
  previousScreen: undefined,
  transitionTime: 0,
  startTime: 0,
  jsStartupTime: 0,
  ttfdTime: 0,
  ttiTime: 0,
  transitionHistory: [],

  setStartTransition: () =>
    set({
      startTime: performance.now(),
    }),

  setCurrentScreen: screenName =>
    set(state =>
      state.currentScreen === screenName
        ? state
        : {
            previousScreen: state.currentScreen,
            currentScreen: screenName,
          },
    ),

  setJsStartupTime: ms =>
    set({
      jsStartupTime: Math.max(0, Math.round(ms)),
    }),

  markFirstDraw: screenName =>
    set(state => {
      const ttfd =
        state.startTime > 0 ? Math.max(0, Math.round(performance.now() - state.startTime)) : 0;

      return {
        previousScreen:
          state.currentScreen !== screenName ? state.currentScreen : state.previousScreen,
        currentScreen: screenName,
        ttfdTime: ttfd,
        transitionTime: ttfd,
      };
    }),

  markTransitionEnd: screenName =>
    set(state => {
      const tti =
        state.startTime > 0
          ? Math.max(0, Math.round(performance.now() - state.startTime))
          : state.ttfdTime;
      const metric: TransitionMetric = {
        screen: screenName,
        ttfdMs: state.ttfdTime,
        ttiMs: tti,
        timestamp: Date.now(),
      };
      logger.debug(`[PERF] ${screenName} | TTFD: ${state.ttfdTime}ms | TTI: ${tti}ms`);

      return {
        ttiTime: tti,
        transitionTime: tti,
        startTime: 0,
        transitionHistory: [...state.transitionHistory, metric].slice(-MAX_HISTORY_LENGTH),
      };
    }),

  setEndTransition: screenName =>
    set(state => {
      const endTime = performance.now();
      const duration = state.startTime > 0 ? Math.max(0, Math.round(endTime - state.startTime)) : 0;
      logger.debug(`[PERF] Chuyển đến: ${screenName} | Thời gian: ${duration}ms`);

      return {
        previousScreen: state.currentScreen,
        currentScreen: screenName,
        transitionTime: duration,
        startTime: 0,
      };
    }),

  clearTransitionHistory: () =>
    set({
      transitionHistory: [],
    }),
}));
