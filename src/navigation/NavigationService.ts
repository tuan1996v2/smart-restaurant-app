import {
  CommonActions,
  StackActions,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { IS_DEV } from '@/env';
import { useNavigationStore } from '@/store/useNavigationStore';
import type { RootStackParamList } from '@/navigation/types';
import logger from '@/utils/logger';

export type { RootStackParamList, ScreenName } from '@/navigation/types';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

const startTimer = () => {
  if (__DEV__ || IS_DEV) {
    useNavigationStore.getState().setStartTransition();
  }
};

const navigate = <RouteName extends keyof RootStackParamList>(
  name: RouteName,
  params?: RootStackParamList[RouteName],
): void => {
  logger.debug('NavigationService.navigate called for:', name);
  if (navigationRef.isReady()) {
    startTimer();
    navigationRef.dispatch(CommonActions.navigate(name as string, params as object | undefined));
  } else {
    logger.warn('NavigationService.navigate failed: navigationRef is NOT ready');
  }
};

const push = <RouteName extends keyof RootStackParamList>(
  name: RouteName,
  params?: RootStackParamList[RouteName],
): void => {
  if (navigationRef.isReady()) {
    startTimer();
    navigationRef.dispatch(StackActions.push(name as string, params));
  }
};

const replace = <RouteName extends keyof RootStackParamList>(
  name: RouteName,
  params?: RootStackParamList[RouteName],
): void => {
  if (navigationRef.isReady()) {
    startTimer();
    navigationRef.dispatch(StackActions.replace(name as string, params));
  }
};

const reset = <RouteName extends keyof RootStackParamList>(
  name: RouteName,
  params?: RootStackParamList[RouteName],
): void => {
  if (navigationRef.isReady()) {
    startTimer();
    navigationRef.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: name as string, params }],
      }),
    );
  }
};

const back = (): void => {
  if (navigationRef.isReady()) {
    startTimer();
    navigationRef.dispatch(CommonActions.goBack());
  }
};

export default {
  navigate,
  push,
  replace,
  reset,
  back,
  navigationRef,
};
