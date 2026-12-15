import { Platform, PermissionsAndroid } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  getMessaging,
  getToken,
  isDeviceRegisteredForRemoteMessages,
  registerDeviceForRemoteMessages,
  onTokenRefresh,
  requestPermission,
  onMessage,
  setBackgroundMessageHandler,
  onNotificationOpenedApp,
  getInitialNotification,
  AuthorizationStatus,
  type RemoteMessage,
} from '@react-native-firebase/messaging';
import NavigationService, { RootStackParamList } from '@/navigation/NavigationService';
import { toast } from '@/components/ui/alert/useAlertStore';

const CHANNEL_ID = 'default_channel_id_v2';

const getMessagingInstance = () => {
  try {
    return getMessaging();
  } catch (error) {
    if (__DEV__) {
      console.warn('[FCM] Firebase messaging unavailable:', error);
    }
    return null;
  }
};

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// Phải đăng ký ở top-level (index.js) ngoài vòng đời React theo chuẩn RNFirebase
export const registerFCMBackgroundHandler = () => {
  const messaging = getMessagingInstance();
  if (!messaging) return;

  setBackgroundMessageHandler(messaging, async () => {
    if (__DEV__) {
      console.log('[FCM] Background message received');
    }
  });
};

// 1. Tạo Channel (Android)
export const createDefaultNotificationChannel = async () => {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Default Channel',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
    });
  } catch (error) {
    if (__DEV__) {
      console.error('[FCM] Channel error:', error);
    }
  }
};

// 2. Xin quyền Android 13+
const requestAndroidPermission = async () => {
  if (Platform.OS === 'android' && Platform.Version >= 33) {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  }
  return true;
};

// 3. Lấy Token
export const getFCMTokenAndSendToServer = async (setDeviceToken?: (token: string) => void) => {
  try {
    const messaging = getMessagingInstance();
    if (!messaging) return;

    const permissionGranted = await requestAndroidPermission();
    if (!permissionGranted) {
      return;
    }

    if (Platform.OS === 'ios' && !isDeviceRegisteredForRemoteMessages(messaging)) {
      await registerDeviceForRemoteMessages(messaging);
    }

    const token = await getToken(messaging);
    if (token) {
      setDeviceToken?.(token);
      if (__DEV__) {
        console.log('[FCM] Token:', token);
      }
    }
  } catch (error) {
    const errorCode = (error as { code?: string })?.code;
    const errorMsg = String(error);
    const isIosSimulatorUnsupported =
      Platform.OS === 'ios' &&
      (errorCode === 'messaging/unregistered' ||
        errorCode === 'messaging/unknown' ||
        errorCode === 'messaging/registration-timeout' ||
        errorMsg.includes('unregistered') ||
        errorMsg.includes('registration-timeout') ||
        errorMsg.includes('APNs'));

    if (isIosSimulatorUnsupported) {
      if (__DEV__) {
        console.warn('[FCM] APNs unavailable (expected on iOS Simulator):', error);
      }
      return;
    }

    if (__DEV__) {
      console.error('[FCM] Token error:', error);
    }
    toast.error('Lỗi khi lấy token thông báo');
  }
};

// 4. Hiển thị thông báo khi đang mở App (Foreground) qua expo-notifications
const showLocalNotification = async (remoteMessage: RemoteMessage) => {
  if (!remoteMessage?.notification) return;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: remoteMessage.notification.title ?? undefined,
        body: remoteMessage.notification.body ?? undefined,
        data: (remoteMessage.data as Record<string, unknown>) ?? {},
        sound: 'default',
      },
      trigger: Platform.OS === 'android' ? { channelId: CHANNEL_ID } : null,
    });
  } catch (error) {
    if (__DEV__) {
      console.log('[FCM] Local notification error:', error);
    }
  }
};

// 5. Xử lý điều hướng khi bấm vào thông báo
const handleNotificationData = (data?: Record<string, unknown> | null) => {
  if (!data) return;

  const screen = typeof data.screen === 'string' ? data.screen : undefined;
  if (screen) {
    NavigationService.navigate(screen as keyof RootStackParamList);
  } else {
    NavigationService.navigate('HomeScreen');
  }
};

// 6. Setup tổng thể — trả về hàm cleanup để tránh nhân đôi listener khi remount
export const setupFCM = async (): Promise<(() => void) | undefined> => {
  const messaging = getMessagingInstance();
  if (!messaging) return undefined;

  await createDefaultNotificationChannel();

  const authStatus = await requestPermission(messaging);
  const enabled =
    authStatus === AuthorizationStatus.AUTHORIZED || authStatus === AuthorizationStatus.PROVISIONAL;

  if (!enabled) return undefined;

  const unsubscribeTokenRefresh = onTokenRefresh(messaging, newToken => {
    if (__DEV__) {
      console.log('[FCM] Token refreshed:', newToken);
    }
  });

  const unsubscribeOnMessage = onMessage(messaging, async remoteMessage => {
    await showLocalNotification(remoteMessage);
  });

  const notifResponseSub = Notifications.addNotificationResponseReceivedListener(response => {
    const data = response.notification.request.content.data as Record<string, unknown> | undefined;
    handleNotificationData(data);
  });

  const unsubscribeOnOpened = onNotificationOpenedApp(messaging, remoteMessage => {
    handleNotificationData(remoteMessage.data as Record<string, unknown> | undefined);
  });

  getInitialNotification(messaging).then(remoteMessage => {
    if (remoteMessage) {
      handleNotificationData(remoteMessage.data as Record<string, unknown> | undefined);
    }
  });

  return () => {
    unsubscribeTokenRefresh();
    unsubscribeOnMessage();
    notifResponseSub.remove();
    unsubscribeOnOpened();
  };
};
