import React, { ReactNode, useEffect } from 'react';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { StatusBar, StyleSheet } from 'react-native';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { I18nextProvider } from 'react-i18next';
import i18n from '@/i18n/i18n';
import { ButtonSwitchTheme } from '@/components/portals/ButtonSwitchTheme';
import { CrashTestFloatingButton } from '@/components/portals/CrashTestFloatingButton';
import CustomAlert from '@/components/ui/alert/CustomAlert';
import ToastContainer from '@/components/ui/toast/ToastContainer';
import GlobalLoadingComponent from '@/components/ui/loading/GlobalLoadingComponent';
import { RealtimeBridge } from '@/features/realtime';
import { setupFCM } from '@/firebase/fcmService';
import { setupFirebaseAnalytics } from '@/firebase/analyticsService';
import { setupRemoteConfig } from '@/firebase/remoteConfigService';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import ErrorBoundary from '@/libs/error-boundary';
import FpsHUD from '@/components/portals/FpsHUD';
import OfflineBanner from '@/components/portals/OfflineBanner';
import AppGateOverlay from '@/components/portals/AppGateOverlay';
import { PermissionModal, setPermissionModalRef } from '@/libs/permissions';
import { observability } from '@/libs/observability';
import { IS_DEV } from '@/env';
import logger from '@/utils/logger';

type Props = {
  children: ReactNode;
};

const handleRenderError = (error: Error, stackTrace: string) => {
  observability.captureError(error, { componentStack: stackTrace, source: 'ErrorBoundary' }, true);
  if (__DEV__) {
    console.error('[ErrorBoundary] Unhandled render error', error, { stackTrace });
  }
};

export default function AppProvider(props: Props) {
  useEffect(() => {
    setupFirebaseAnalytics();
    const teardownObservability = observability.init();
    StatusBar.setHidden(false);
    let unsubscribeFCM: (() => void) | undefined;
    let unsubscribeRemoteConfig: (() => void) | undefined;
    let isMounted = true;

    setupFCM()
      .then(cleanup => {
        if (!isMounted) {
          cleanup?.();
        } else {
          unsubscribeFCM = cleanup;
        }
      })
      .catch(err => {
        logger.error('[AppProvider] setupFCM failed', err);
      });

    setupRemoteConfig()
      .then(cleanup => {
        if (!isMounted) {
          cleanup?.();
        } else {
          unsubscribeRemoteConfig = cleanup;
        }
      })
      .catch(err => {
        logger.error('[AppProvider] setupRemoteConfig failed', err);
      });

    return () => {
      isMounted = false;
      unsubscribeFCM?.();
      unsubscribeRemoteConfig?.();
      teardownObservability();
    };
  }, []);

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <KeyboardProvider>
        <GestureHandlerRootView style={styles.rootView}>
          <I18nextProvider i18n={i18n}>
            <ErrorBoundary onError={handleRenderError}>{props.children}</ErrorBoundary>
            {__DEV__ || IS_DEV ? <FpsHUD /> : null}
            {__DEV__ || IS_DEV ? <ButtonSwitchTheme /> : null}
            {__DEV__ || IS_DEV ? <CrashTestFloatingButton /> : null}
            <OfflineBanner />
            <RealtimeBridge />
            <AppGateOverlay />
            <GlobalLoadingComponent />
            <ToastContainer />
            <CustomAlert />
            <PermissionModal ref={setPermissionModalRef} />
          </I18nextProvider>
        </GestureHandlerRootView>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  rootView: {
    flex: 1,
  },
});
