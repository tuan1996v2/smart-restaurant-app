import React, { useEffect, useMemo, useRef } from 'react';
import { createStaticNavigation, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import BootSplash from 'react-native-bootsplash';
import { useNavigationStore } from '@/store/useNavigationStore';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import logger from '@/utils/logger';
import analytics from '@/utils/analytics';
import { IS_DEV } from '@/env';
import { markAppReady } from '@/utils/perfMonitor';
import { observability } from '@/libs/observability';
import { navigationRef } from './NavigationService';
import { linking } from './linking';
import type { ScreenName } from './types';
import HomeScreen from '@/screens/home/HomeScreen';
import MyModalScreen from '@/screens/home/MyModalScreen';
import { LoginScreen } from '@/features/auth';
// @module:social-feed:start
import DetailScreen from '@/screens/detail/DetailScreen';
import StoryScreen from '@/screens/detail/StoryScreen';
// @module:social-feed:end
// @module:swipeable:start
import SwipeableScreen from '@/screens/swipeable/SwipeableScreen';
// @module:swipeable:end
// @module:camera:start
import { CameraScreen } from '@/screens/camera/screens/CameraScreen';
import { PhotoScreen } from '@/screens/camera/screens/PhotoScreen';
import { VideoScreen } from '@/screens/camera/screens/VideoScreen';
// @module:camera:end
// @module:qr-scan:start
import QrScanScreen from '@/screens/qrScan/screen/QrScanScreen';
// @module:qr-scan:end
// @module:register-form:start
import RegisterScreen from '@/screens/register/RegisterScreen';
// @module:register-form:end
// @module:otp:start
import OtpDemoScreen from '@/screens/otp/OtpDemoScreen';
// @module:otp:end
// @module:chat:start
import ChatSimulatorScreen from '@/screens/chatSimulator/ChatSimulatorScreen';
import ChatDemoScreen from '@/screens/chatDemo/ChatDemoScreen';
// @module:chat:end
// @module:network-simulator:start
import NetworkSimulatorScreen from '@/screens/networkSimulator/NetworkSimulatorScreen';
// @module:network-simulator:end
// @module:component-gallery:start
import ComponentGalleryScreen from '@/screens/componentGallery/ComponentGalleryScreen';
// @module:component-gallery:end
import FlightRecorderScreen from '@/screens/diagnostics/FlightRecorderScreen';
import SettingsScreen from '@/screens/settings/SettingsScreen';
import WebViewScreen from '@/screens/webview/WebViewScreen';
// @module:map:start
import MapScreen from '@/screens/map/MapScreen';
// @module:map:end

const MainStack = {
  HomeScreen: {
    screen: HomeScreen,
    options: { title: 'Trang chủ', headerShown: false },
  },
  LoginScreen: {
    screen: LoginScreen,
    options: { title: 'Đăng nhập', headerShown: false },
  },
  // @module:social-feed:start
  DetailScreen: {
    screen: DetailScreen,
    options: { title: 'Màn Detail', headerShown: false },
  },
  StoryScreen: {
    screen: StoryScreen,
    options: {
      presentation: 'transparentModal' as const,
      headerShown: false,
      animation: 'fade' as const,
    },
  },
  // @module:social-feed:end
  // @module:swipeable:start
  SwipeableScreen: {
    screen: SwipeableScreen,
    options: { title: 'Swipeable List', headerShown: true },
  },
  // @module:swipeable:end
  // @module:camera:start
  CameraScreen: {
    screen: CameraScreen,
    options: { title: 'Camera', headerShown: false },
  },
  PhotoScreen: {
    screen: PhotoScreen,
    options: { title: 'Photo', headerShown: false },
  },
  VideoScreen: {
    screen: VideoScreen,
    options: { title: 'Video', headerShown: false },
  },
  // @module:camera:end
  // @module:qr-scan:start
  QrScanScreen: {
    screen: QrScanScreen,
    options: { title: 'QrScanScreen', headerShown: false },
  },
  // @module:qr-scan:end
  // @module:register-form:start
  RegisterScreen: {
    screen: RegisterScreen,
    options: { title: 'Màn RegisterScreen' },
  },
  // @module:register-form:end
  MyModalScreen: {
    screen: MyModalScreen,
    options: {
      presentation: 'transparentModal' as const,
      headerShown: false,
      contentStyle: { backgroundColor: 'transparent' },
      animation: 'fade_from_bottom' as const,
    },
  },
  // @module:otp:start
  OtpDemoScreen: {
    screen: OtpDemoScreen,
    options: { title: 'OTP Demo', headerShown: false },
  },
  // @module:otp:end
  // @module:chat:start
  ChatSimulatorScreen: {
    screen: ChatSimulatorScreen,
    options: { title: 'Mô phỏng Chat', headerShown: false },
  },
  ChatDemoScreen: {
    screen: ChatDemoScreen,
    options: { title: 'Mô phỏng Tin Nhắn', headerShown: false },
  },
  // @module:chat:end
  // @module:network-simulator:start
  NetworkSimulatorScreen: {
    screen: NetworkSimulatorScreen,
    options: { title: 'Network Simulator', headerShown: false },
  },
  // @module:network-simulator:end
  // @module:component-gallery:start
  ComponentGalleryScreen: {
    screen: ComponentGalleryScreen,
    options: { title: 'Thư Viện Component', headerShown: false },
  },
  // @module:component-gallery:end
  FlightRecorderScreen: {
    screen: FlightRecorderScreen,
    options: { title: 'Flight Recorder', headerShown: false },
  },
  SettingsScreen: {
    screen: SettingsScreen,
    options: { title: 'Settings', headerShown: false },
  },
  WebViewScreen: {
    screen: WebViewScreen,
    options: { title: 'In-App Browser', headerShown: false },
  },
  // @module:map:start
  MapScreen: {
    screen: MapScreen,
    options: { title: 'Bản Đồ & Chỉ Đường', headerShown: false },
  },
  // @module:map:end
};

export const RootStack = createNativeStackNavigator({
  initialRouteName: 'HomeScreen',
  screens: MainStack,
  screenOptions: {
    headerShown: true,
  },
  screenListeners: ({ route }) => ({
    transitionStart: e => {
      if ((!__DEV__ && !IS_DEV) || e.data.closing) {
        return;
      }
      const store = useNavigationStore.getState();
      if (store.startTime === 0) {
        store.setStartTransition();
      }
    },
    transitionEnd: e => {
      if ((!__DEV__ && !IS_DEV) || e.data.closing) {
        return;
      }
      useNavigationStore.getState().markTransitionEnd(route.name as ScreenName);
    },
  }),
});

const Navigation = createStaticNavigation(RootStack);

const AppNavigation = () => {
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const rafRef = useRef<{ outer: number | null; inner: number | null }>({
    outer: null,
    inner: null,
  });

  useEffect(() => {
    const rafs = rafRef.current;
    return () => {
      if (rafs.outer !== null) {
        cancelAnimationFrame(rafs.outer);
      }
      if (rafs.inner !== null) {
        cancelAnimationFrame(rafs.inner);
      }
    };
  }, []);

  const navTheme = useMemo(
    () => ({
      ...(mode === 'dark' ? DarkTheme : DefaultTheme),
      dark: mode === 'dark',
      colors: {
        ...(mode === 'dark' ? DarkTheme.colors : DefaultTheme.colors),
        primary: theme.primary,
        background: theme.background,
        card: theme.card,
        text: theme.text,
        border: theme.border,
        notification: theme.error,
      },
    }),
    [mode, theme],
  );

  return (
    <Navigation
      theme={navTheme}
      linking={linking}
      onReady={() => {
        const currentRoute = navigationRef.getCurrentRoute();
        if (currentRoute) {
          useNavigationStore.getState().setCurrentScreen(currentRoute.name as ScreenName);
        }
        if (__DEV__ || IS_DEV) {
          const startupMs = markAppReady();
          if (startupMs !== null) {
            useNavigationStore.getState().setJsStartupTime(startupMs);
            logger.debug(`[PERF] JS Startup Ready: ${startupMs}ms`);
          }
        }
        logger.debug('[Navigation] Ready');
        BootSplash.hide({ fade: true });
      }}
      ref={navigationRef}
      onStateChange={() => {
        const currentRoute = navigationRef.getCurrentRoute();
        if (currentRoute) {
          const routeName = currentRoute.name as ScreenName;
          useNavigationStore.getState().setCurrentScreen(routeName);
          analytics.trackScreen(routeName);
          observability.addBreadcrumb('NAV', `Screen -> ${routeName}`, { screen: routeName });
          if (__DEV__ || IS_DEV) {
            if (rafRef.current.outer !== null) {
              cancelAnimationFrame(rafRef.current.outer);
            }
            if (rafRef.current.inner !== null) {
              cancelAnimationFrame(rafRef.current.inner);
            }
            rafRef.current.outer = requestAnimationFrame(() => {
              rafRef.current.inner = requestAnimationFrame(() => {
                useNavigationStore.getState().markFirstDraw(routeName);
              });
            });
          }
        }
      }}
    />
  );
};

export default AppNavigation;
