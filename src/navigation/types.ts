export type RootStackParamList = {
  HomeScreen: undefined;
  LoginScreen: undefined;
  RegisterScreen: undefined;
  ChangePasswordScreen: undefined;
  ProfileScreen: undefined;
  TableSelectionScreen: undefined;
  TableDetailScreen: { tableId: number };
  DeviceBindScreen: { tableCode?: string } | undefined;
  MenuScreen: { staffMode?: boolean } | undefined;
  CartScreen: { staffMode?: boolean } | undefined;
  OrderDetailScreen: { orderId: number; staffMode?: boolean };
  KitchenScreen: undefined;
  CashierScreen: undefined;
  RevenueReportScreen: undefined;
  MenuManagementScreen: undefined;
  InventoryScreen: undefined;
  StaffManagementScreen: undefined;
  FloorManagementScreen: undefined;
  DeviceLogsScreen: { tableId?: number; tableCode?: string } | undefined;
  FlightRecorderScreen: undefined;
  SettingsScreen: undefined;
  WebViewScreen: { url?: string; title?: string } | undefined;
};

export type ScreenName = keyof RootStackParamList;
