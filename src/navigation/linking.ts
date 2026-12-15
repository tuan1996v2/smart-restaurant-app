import type { LinkingOptions } from '@react-navigation/native';
import type { RootStackParamList } from './types';

/**
 * Cấu hình Deep Linking & Universal Links mặc định cho Template.
 * - Custom scheme: `tuancore://detail/123`
 * - Universal Link: `https://tuancore.app/detail/123`
 */
export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['tuancore://', 'https://tuancore.app'],
  config: {
    screens: {
      HomeScreen: '',
      LoginScreen: 'login',
      // @module:social-feed:start
      DetailScreen: 'detail/:productId?',
      // @module:social-feed:end
      // @module:otp:start
      OtpDemoScreen: 'otp',
      // @module:otp:end
      // @module:qr-scan:start
      QrScanScreen: 'qr-scan',
      // @module:qr-scan:end
      // @module:chat:start
      ChatDemoScreen: 'chat',
      // @module:chat:end
      // @module:network-simulator:start
      NetworkSimulatorScreen: 'network',
      // @module:network-simulator:end
      FlightRecorderScreen: 'diagnostics',
      SettingsScreen: 'settings',
      WebViewScreen: 'webview',
      // @module:map:start
      MapScreen: 'map',
      // @module:map:end
    },
  },
};
