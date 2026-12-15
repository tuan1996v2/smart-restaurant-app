export type RootStackParamList = {
  HomeScreen: undefined;
  LoginScreen: undefined;
  RegisterScreen: undefined;
  ChangePasswordScreen: undefined;
  ProfileScreen: undefined;
  TableSelectionScreen: undefined;
  MenuScreen: undefined;
  CartScreen: undefined;
  OrderDetailScreen: { orderId: number };
  KitchenScreen: undefined;
  CashierScreen: undefined;
  RevenueReportScreen: undefined;
  StaffManagementScreen: undefined;
  FlightRecorderScreen: undefined;
  SettingsScreen: undefined;
  WebViewScreen: { url?: string; title?: string } | undefined;
};

export type ScreenName = keyof RootStackParamList;
