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
import { ChangePasswordScreen, LoginScreen, ProfileScreen, RegisterScreen } from '@/features/auth';
import {
  CartScreen,
  DeviceBindScreen,
  MenuScreen,
  OrderDetailScreen,
  TableDetailScreen,
  TableSelectionScreen,
} from '@/features/guest';
import { KitchenScreen } from '@/features/kitchen';
import { CashierScreen } from '@/features/cashier';
import {
  DeviceLogsScreen,
  FloorManagementScreen,
  MenuManagementScreen,
  RevenueReportScreen,
  StaffManagementScreen,
} from '@/features/admin';
import { InventoryScreen } from '@/features/inventory';
import FlightRecorderScreen from '@/screens/diagnostics/FlightRecorderScreen';
import SettingsScreen from '@/screens/settings/SettingsScreen';
import WebViewScreen from '@/screens/webview/WebViewScreen';

const MainStack = {
  HomeScreen: {
    screen: HomeScreen,
    options: { title: 'Smart Restaurant', headerShown: false },
  },
  LoginScreen: {
    screen: LoginScreen,
    options: { title: 'Đăng nhập', headerShown: false },
  },
  RegisterScreen: {
    screen: RegisterScreen,
    options: { title: 'Đăng ký nhân viên', headerShown: false },
  },
  ChangePasswordScreen: {
    screen: ChangePasswordScreen,
    options: { title: 'Đổi mật khẩu', headerShown: false },
  },
  ProfileScreen: {
    screen: ProfileScreen,
    options: { title: 'Hồ sơ cá nhân', headerShown: false },
  },
  TableSelectionScreen: {
    screen: TableSelectionScreen,
    options: { title: 'Sơ đồ bàn', headerShown: false },
  },
  TableDetailScreen: {
    screen: TableDetailScreen,
    options: { title: 'Chi tiết bàn', headerShown: false },
  },
  DeviceBindScreen: {
    screen: DeviceBindScreen,
    options: { title: 'Gắn iPad tại bàn', headerShown: false },
  },
  MenuScreen: {
    screen: MenuScreen,
    options: { title: 'Thực đơn', headerShown: false },
  },
  CartScreen: {
    screen: CartScreen,
    options: { title: 'Giỏ hàng', headerShown: false },
  },
  OrderDetailScreen: {
    screen: OrderDetailScreen,
    options: { title: 'Chi tiết đơn hàng', headerShown: false },
  },
  KitchenScreen: {
    screen: KitchenScreen,
    options: { title: 'Bếp', headerShown: false },
  },
  CashierScreen: {
    screen: CashierScreen,
    options: { title: 'Thu ngân', headerShown: false },
  },
  RevenueReportScreen: {
    screen: RevenueReportScreen,
    options: { title: 'Báo cáo doanh thu', headerShown: false },
  },
  MenuManagementScreen: {
    screen: MenuManagementScreen,
    options: { title: 'Quản lý thực đơn', headerShown: false },
  },
  InventoryScreen: {
    screen: InventoryScreen,
    options: { title: 'Kho nguyên liệu', headerShown: false },
  },
  StaffManagementScreen: {
    screen: StaffManagementScreen,
    options: { title: 'Quản lý nhân viên', headerShown: false },
  },
  FloorManagementScreen: {
    screen: FloorManagementScreen,
    options: { title: 'Quản lý tầng / khu vực', headerShown: false },
  },
  DeviceLogsScreen: {
    screen: DeviceLogsScreen,
    options: { title: 'Lịch sử gắn/gỡ iPad', headerShown: false },
  },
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
