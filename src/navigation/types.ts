/**
 * Single Source of Truth cho toàn bộ Navigation types.
 * Tách riêng file này để phá vỡ hoàn toàn vòng phụ thuộc (circular dependency)
 * giữa AppNavigation <-> NavigationService <-> useNavigationStore.
 */

export interface StoryParamItem {
  id: string;
  userName: string;
  avatar: string;
  storyImage: string;
  thumpImage: string;
}

export type RootStackParamList = {
  HomeScreen: undefined;
  LoginScreen: undefined;
  // @module:social-feed:start
  DetailScreen: { productId?: number } | undefined;
  StoryScreen: { stories: StoryParamItem[]; initialIndex: number };
  // @module:social-feed:end
  // @module:swipeable:start
  SwipeableScreen: undefined;
  // @module:swipeable:end
  // @module:camera:start
  CameraScreen: undefined;
  PhotoScreen: { photoUri: string };
  VideoScreen: { videoURL: string };
  // @module:camera:end
  // @module:qr-scan:start
  QrScanScreen: undefined;
  // @module:qr-scan:end
  // @module:register-form:start
  RegisterScreen: undefined;
  // @module:register-form:end
  MyModalScreen: undefined;
  // @module:otp:start
  OtpDemoScreen: undefined;
  // @module:otp:end
  // @module:chat:start
  ChatSimulatorScreen: undefined;
  ChatDemoScreen: undefined;
  // @module:chat:end
  // @module:network-simulator:start
  NetworkSimulatorScreen: undefined;
  // @module:network-simulator:end
  // @module:component-gallery:start
  ComponentGalleryScreen: undefined;
  // @module:component-gallery:end
  FlightRecorderScreen: undefined;
  SettingsScreen: undefined;
  WebViewScreen: { url?: string; title?: string } | undefined;
  // @module:map:start
  MapScreen: undefined;
  // @module:map:end
};

export type ScreenName = keyof RootStackParamList;
