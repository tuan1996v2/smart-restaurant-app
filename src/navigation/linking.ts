import type { LinkingOptions } from '@react-navigation/native';
import type { RootStackParamList } from './types';

/**
 * Deep Linking & Universal Links cho Smart Restaurant App.
 * - Custom scheme: `smartrestaurant://tables`
 * - Universal Link: `https://smartrestaurant.app/tables`
 */
export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['smartrestaurant://', 'https://smartrestaurant.app'],
  config: {
    screens: {
      HomeScreen: '',
      LoginScreen: 'login',
      RegisterScreen: 'register',
      ChangePasswordScreen: 'change-password',
      ProfileScreen: 'profile',
      TableSelectionScreen: 'tables',
      TableDetailScreen: 'tables/:tableId',
      DeviceBindScreen: 'bind-device',
      MenuScreen: 'menu',
      CartScreen: 'cart',
      OrderDetailScreen: 'orders/:orderId',
      KitchenScreen: 'kitchen',
      CashierScreen: 'cashier',
      RevenueReportScreen: 'report',
      StaffManagementScreen: 'staff',
      FloorManagementScreen: 'floors',
      DeviceLogsScreen: 'device-logs',
      FlightRecorderScreen: 'diagnostics',
      SettingsScreen: 'settings',
      WebViewScreen: 'webview',
    },
  },
};
