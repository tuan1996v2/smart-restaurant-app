/* eslint-disable @typescript-eslint/no-require-imports */
import type { ReactNode } from 'react';

type ChildrenProps = { children?: ReactNode };

jest.mock('react-native-keyboard-controller', () => {
  const { View, ScrollView } = require('react-native');
  return {
    KeyboardProvider: ({ children }: ChildrenProps) => children,
    KeyboardAwareScrollView: ScrollView,
    KeyboardStickyView: View,
    useKeyboardHandler: jest.fn(),
    useReanimatedKeyboardAnimation: () => ({
      height: { value: 0 },
      progress: { value: 0 },
    }),
  };
});

jest.mock('react-native-worklets', () => ({
  runOnJS: <T extends (...args: unknown[]) => unknown>(fn: T) => fn,
  runOnUI: <T extends (...args: unknown[]) => unknown>(fn: T) => fn,
}));

jest.mock('react-native-reanimated', () => {
  const { View, Text, Image, ScrollView, FlatList } = require('react-native');
  const Animated = {
    View,
    Text,
    Image,
    ScrollView,
    FlatList,
    createAnimatedComponent: <T>(Comp: T) => Comp,
  };
  return {
    __esModule: true,
    default: Animated,
    ...Animated,
    useSharedValue: <T>(initial: T) => ({ value: initial }),
    useDerivedValue: <T>(fn: () => T) => ({ value: fn() }),
    useAnimatedStyle: () => ({}),
    useAnimatedProps: () => ({}),
    useAnimatedScrollHandler: () => jest.fn(),
    useFrameCallback: jest.fn(),
    withTiming: <T>(val: T) => val,
    withSpring: <T>(val: T) => val,
    withRepeat: <T>(val: T) => val,
    withSequence: <T>(...vals: T[]) => vals[0],
    withDelay: <T>(_delay: number, val: T) => val,
    interpolate: (val: number) => val,
    interpolateColor: () => '#000000',
    Extrapolation: { CLAMP: 'clamp', EXTEND: 'extend', IDENTITY: 'identity' },
    Easing: {
      linear: jest.fn(),
      ease: jest.fn(),
      bezier: () => jest.fn(),
      out: <T>(fn: T) => fn,
    },
    runOnJS: <T extends (...args: unknown[]) => unknown>(fn: T) => fn,
    runOnUI: <T extends (...args: unknown[]) => unknown>(fn: T) => fn,
    cancelAnimation: jest.fn(),
    FadeIn: { duration: () => ({}) },
    FadeOut: { duration: () => ({}) },
  };
});

jest.mock('react-native-gesture-handler', () => {
  const { ScrollView, FlatList } = require('react-native');
  const createGesture = () => {
    const g: Record<string, () => unknown> = {};
    [
      'onBegin',
      'onStart',
      'onUpdate',
      'onEnd',
      'onFinalize',
      'maxDuration',
      'activeOffsetX',
      'activeOffsetY',
      'failOffsetX',
      'failOffsetY',
      'minDistance',
      'numberOfTaps',
      'enabled',
      'simultaneousWithExternalGesture',
    ].forEach(method => {
      g[method] = () => g;
    });
    return g;
  };
  return {
    GestureHandlerRootView: ({ children }: ChildrenProps) => children,
    GestureDetector: ({ children }: ChildrenProps) => children,
    Gesture: {
      Pan: createGesture,
      Tap: createGesture,
      Pinch: createGesture,
      Fling: createGesture,
      LongPress: createGesture,
      Exclusive: (...gestures: unknown[]) => gestures[0],
      Simultaneous: (...gestures: unknown[]) => gestures[0],
      Race: (...gestures: unknown[]) => gestures[0],
    },
    ScrollView,
    FlatList,
    State: {},
    Directions: {},
  };
});

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const { View } = require('react-native');
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  const frame = { x: 0, y: 0, width: 390, height: 844 };
  const SafeAreaInsetsContext = React.createContext(inset);
  const SafeAreaFrameContext = React.createContext(frame);
  return {
    SafeAreaProvider: ({ children }: ChildrenProps) => children,
    SafeAreaView: View,
    SafeAreaInsetsContext,
    SafeAreaFrameContext,
    useSafeAreaInsets: () => inset,
    useSafeAreaFrame: () => frame,
    initialWindowMetrics: { insets: inset, frame },
  };
});

jest.mock('react-native-screens', () => {
  const { View } = require('react-native');
  return new Proxy(
    {
      enableScreens: jest.fn(),
      screensEnabled: jest.fn(() => true),
      enableFreeze: jest.fn(),
      freezeEnabled: jest.fn(() => false),
      shouldUseActivityState: true,
    } as Record<string, unknown>,
    {
      get(target, prop: string) {
        if (prop in target) return target[prop];
        if (prop === '__esModule') return true;
        return View;
      },
    },
  );
});

jest.mock('react-native-bootsplash', () => ({
  hide: jest.fn().mockResolvedValue(undefined),
  isVisible: jest.fn().mockResolvedValue(false),
  useHideAnimation: jest.fn(),
}));

jest.mock('expo-localization', () => ({
  getLocales: () => [
    {
      regionCode: 'VN',
      languageTag: 'vi-VN',
      languageCode: 'vi',
      textDirection: 'ltr',
      digitGroupingSeparator: ',',
      decimalSeparator: '.',
      measurementSystem: 'metric',
      currencyCode: 'VND',
      currencySymbol: '₫',
      temperatureUnit: 'celsius',
    },
  ],
  getCalendars: () => [
    {
      calendar: 'gregorian',
      timeZone: 'Asia/Ho_Chi_Minh',
      uses24hourClock: true,
      firstWeekday: 1,
    },
  ],
  useLocales: () => [{ languageCode: 'vi', languageTag: 'vi-VN', regionCode: 'VN' }],
  useCalendars: () => [{ calendar: 'gregorian', timeZone: 'Asia/Ho_Chi_Minh' }],
}));

jest.mock('react-native-svg', () => {
  const React = require('react');
  const { View } = require('react-native');
  const SvgMock = (props: Record<string, unknown> & ChildrenProps) =>
    React.createElement(View, props, props.children);
  return {
    __esModule: true,
    default: SvgMock,
    Svg: SvgMock,
    Path: SvgMock,
    Circle: SvgMock,
    Rect: SvgMock,
    Line: SvgMock,
    G: SvgMock,
    Defs: SvgMock,
    LinearGradient: SvgMock,
    Stop: SvgMock,
    Polygon: SvgMock,
    Polyline: SvgMock,
  };
});

jest.mock('@react-native-firebase/app', () => ({
  getApp: jest.fn(() => ({})),
}));

jest.mock('@react-native-firebase/messaging', () => ({
  getMessaging: jest.fn(() => ({})),
  getToken: jest.fn().mockResolvedValue('mock-fcm-token'),
  isDeviceRegisteredForRemoteMessages: jest.fn(() => true),
  registerDeviceForRemoteMessages: jest.fn().mockResolvedValue(undefined),
  onTokenRefresh: jest.fn(() => jest.fn()),
  requestPermission: jest.fn().mockResolvedValue(1),
  onMessage: jest.fn(() => jest.fn()),
  setBackgroundMessageHandler: jest.fn(),
  onNotificationOpenedApp: jest.fn(() => jest.fn()),
  getInitialNotification: jest.fn().mockResolvedValue(null),
  AuthorizationStatus: { AUTHORIZED: 1, PROVISIONAL: 2, DENIED: 0 },
}));

jest.mock('@react-native-firebase/crashlytics', () => ({
  getCrashlytics: jest.fn(() => ({})),
  log: jest.fn(),
  recordError: jest.fn(),
  setUserId: jest.fn().mockResolvedValue(null),
  setAttribute: jest.fn().mockResolvedValue(null),
  setAttributes: jest.fn().mockResolvedValue(null),
  setCrashlyticsCollectionEnabled: jest.fn().mockResolvedValue(null),
  crash: jest.fn(),
}));

jest.mock('@react-native-firebase/analytics', () => ({
  getAnalytics: jest.fn(() => ({})),
  logScreenView: jest.fn().mockResolvedValue(undefined),
  logEvent: jest.fn().mockResolvedValue(undefined),
  setUserId: jest.fn().mockResolvedValue(undefined),
  resetAnalyticsData: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@react-native-firebase/remote-config', () => ({
  getRemoteConfig: jest.fn(() => ({
    settings: { minimumFetchIntervalMillis: 0, fetchTimeoutMillis: 15000 },
    defaultConfig: {},
  })),
  fetchAndActivate: jest.fn().mockResolvedValue(false),
  activate: jest.fn().mockResolvedValue(false),
  getString: jest.fn(() => ''),
  getValue: jest.fn(() => ({
    asString: () => '',
    asBoolean: () => false,
    asNumber: () => 0,
  })),
  onConfigUpdate: jest.fn(() => jest.fn()),
}));

jest.mock('expo-image', () => {
  const { Image } = require('react-native');
  Image.clearDiskCache = jest.fn().mockResolvedValue(true);
  Image.clearMemoryCache = jest.fn().mockResolvedValue(true);
  Image.prefetch = jest.fn().mockResolvedValue(true);
  return { Image };
});

jest.mock('expo-linear-gradient', () => {
  const { View } = require('react-native');
  return { LinearGradient: View };
});

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn().mockResolvedValue(null),
  getPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted', granted: true }),
  requestPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted', granted: true }),
  scheduleNotificationAsync: jest.fn().mockResolvedValue('mock-id'),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  AndroidImportance: { HIGH: 4, DEFAULT: 3 },
  SchedulableTriggerInputTypes: { TIME_INTERVAL: 'timeInterval', DATE: 'date' },
}));

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn().mockResolvedValue(undefined),
  notificationAsync: jest.fn().mockResolvedValue(undefined),
  selectionAsync: jest.fn().mockResolvedValue(undefined),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

jest.mock('expo-local-authentication', () => ({
  hasHardwareAsync: jest.fn().mockResolvedValue(true),
  isEnrolledAsync: jest.fn().mockResolvedValue(true),
  supportedAuthenticationTypesAsync: jest.fn().mockResolvedValue([1, 2]),
  authenticateAsync: jest.fn().mockResolvedValue({ success: true }),
  AuthenticationType: { FINGERPRINT: 1, FACIAL_RECOGNITION: 2, IRIS: 3 },
}));

jest.mock('expo-application', () => ({
  applicationName: 'Best Performance',
  applicationId: 'com.template.dev',
  nativeApplicationVersion: '1.0.0',
  nativeBuildVersion: '1',
}));

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { executionEnvironment: 'bare', expoConfig: { version: '1.0.0' } },
}));

jest.mock('expo-file-system', () => {
  const joinParts = (parts: Array<string | { uri?: string } | undefined>) =>
    parts.map(p => (typeof p === 'string' ? p : p?.uri || '')).join('/');

  class MockFile {
    uri: string;
    constructor(...parts: Array<string | { uri?: string } | undefined>) {
      this.uri = joinParts(parts);
    }
  }
  class MockDirectory {
    uri: string;
    exists: boolean;
    constructor(...parts: Array<string | { uri?: string } | undefined>) {
      this.uri = joinParts(parts);
      this.exists = false;
    }
    create = jest.fn();
    delete = jest.fn();
    info = jest.fn(() => ({ exists: false, size: 0 }));
    list = jest.fn(() => []);
  }
  class MockDownloadTask {
    downloadAsync = jest.fn().mockResolvedValue({ uri: 'file:///cache/sample.jpg' });
    cancel = jest.fn();
    release = jest.fn();
  }
  return {
    File: MockFile,
    Directory: MockDirectory,
    DownloadTask: MockDownloadTask,
    Paths: {
      cache: { uri: 'file:///cache' },
      document: { uri: 'file:///documents' },
      totalDiskSpace: 64 * 1024 * 1024 * 1024,
      availableDiskSpace: 32 * 1024 * 1024 * 1024,
    },
  };
});

jest.mock('react-native-webview', () => {
  const { View } = require('react-native');
  return { WebView: View };
});

jest.mock('expo-clipboard', () => ({
  setStringAsync: jest.fn().mockResolvedValue(true),
  getStringAsync: jest.fn().mockResolvedValue(''),
  hasStringAsync: jest.fn().mockResolvedValue(false),
}));

jest.mock('react-native-reanimated-carousel', () => {
  const { View } = require('react-native');
  return {
    Carousel: View,
    Pagination: { Basic: View },
  };
});

jest.mock('@shopify/flash-list', () => {
  const { FlatList } = require('react-native');
  return { FlashList: FlatList };
});

jest.mock('react-native-mmkv', () => {
  const createInMemoryMMKV = () => {
    const store = new Map<string, string | boolean | number>();
    return {
      getString: (key: string) => {
        const v = store.get(key);
        return typeof v === 'string' ? v : undefined;
      },
      getBoolean: (key: string) => {
        const v = store.get(key);
        return typeof v === 'boolean' ? v : undefined;
      },
      getNumber: (key: string) => {
        const v = store.get(key);
        return typeof v === 'number' ? v : undefined;
      },
      set: (key: string, value: string | boolean | number) => {
        store.set(key, value);
      },
      contains: (key: string) => store.has(key),
      remove: (key: string) => store.delete(key),
      getAllKeys: () => Array.from(store.keys()),
      clearAll: () => store.clear(),
    };
  };
  return {
    createMMKV: () => createInMemoryMMKV(),
    createMockMMKV: () => createInMemoryMMKV(),
  };
});

(globalThis as Record<string, unknown>).__reanimatedWorkletInit = jest.fn();
