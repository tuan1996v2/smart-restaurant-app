import * as firebaseAnalytics from '@react-native-firebase/analytics';
import { setupFirebaseAnalytics } from '@/firebase/analyticsService';
import {
  applyRemoteConfigGate,
  DEFAULT_FORCE_UPDATE_CONFIG,
  DEFAULT_MAINTENANCE_CONFIG,
  parseJsonConfig,
  type ForceUpdateConfig,
  type MaintenanceConfig,
} from '@/firebase/remoteConfigService';
import { useFeatureFlagStore } from '@/store/useFeatureFlagStore';
import analytics, { setAnalyticsProvider } from '@/utils/analytics';
import { compareSemver, isVersionOutdated } from '@/utils/semver';

describe('semver utilities', () => {
  test('compareSemver compares major, minor, patch and handles v-prefix', () => {
    expect(compareSemver('1.0.0', '1.0.0')).toBe(0);
    expect(compareSemver('1.0.0', '1.0.1')).toBe(-1);
    expect(compareSemver('1.2.0', '1.10.0')).toBe(-1);
    expect(compareSemver('v2.0', '2.0.0')).toBe(0);
    expect(compareSemver('2.1.0', '1.9.9')).toBe(1);
  });

  test('isVersionOutdated returns true only when current < minRequired', () => {
    expect(isVersionOutdated('1.0.0', '1.1.0')).toBe(true);
    expect(isVersionOutdated('1.1.0', '1.1.0')).toBe(false);
    expect(isVersionOutdated('1.2.0', '1.1.0')).toBe(false);
    expect(isVersionOutdated('', '1.1.0')).toBe(false);
    expect(isVersionOutdated('1.0.0', '')).toBe(false);
  });
});

describe('Remote Config 2-key JSON gate (maintenance_config & force_update_config)', () => {
  const baseMaintenance: MaintenanceConfig = {
    enabled: false,
    title: 'Hệ thống đang bảo trì',
    message: 'Đang nâng cấp máy chủ',
  };

  const baseForceUpdate: ForceUpdateConfig = {
    enabled: false,
    minVersion: '1.2.0',
    title: 'Yêu cầu cập nhật',
    message: 'Vui lòng cập nhật lên bản mới',
    storeUrlIos: 'https://apps.apple.com/app/id123',
    storeUrlAndroid: 'https://play.google.com/store/apps/details?id=com.smartrestaurant.app',
  };

  beforeEach(() => {
    useFeatureFlagStore.getState().resetRuntimeGates();
  });

  test('parseJsonConfig safely merges valid JSON and falls back on malformed JSON', () => {
    const merged = parseJsonConfig(
      '{"enabled":true,"title":"Bảo trì"}',
      DEFAULT_MAINTENANCE_CONFIG,
    );
    expect(merged.enabled).toBe(true);
    expect(merged.title).toBe('Bảo trì');
    expect(merged.message).toBe(DEFAULT_MAINTENANCE_CONFIG.message);

    const fallback = parseJsonConfig('{invalid json', DEFAULT_FORCE_UPDATE_CONFIG);
    expect(fallback).toEqual(DEFAULT_FORCE_UPDATE_CONFIG);
  });

  test('locks app when maintenance.enabled = true and unlocks immediately when enabled = false', () => {
    const locked = applyRemoteConfigGate(
      { ...baseMaintenance, enabled: true },
      baseForceUpdate,
      '1.0.0',
    );
    expect(locked).toBe('maintenance');
    expect(useFeatureFlagStore.getState().isMaintenanceMode).toBe(true);
    expect(useFeatureFlagStore.getState().maintenanceMessage).toBe('Đang nâng cấp máy chủ');

    // Khi bảo trì xong -> đổi enabled = false -> mở khoá app ngay
    const unlocked = applyRemoteConfigGate(
      { ...baseMaintenance, enabled: false },
      baseForceUpdate,
      '1.0.0',
    );
    expect(unlocked).toBe('none');
    expect(useFeatureFlagStore.getState().isMaintenanceMode).toBe(false);
    expect(useFeatureFlagStore.getState().isForceUpdateRequired).toBe(false);
  });

  test('only triggers force update when enabled = true AND currentVersion < minVersion', () => {
    // minVersion cao hơn nhưng enabled = false -> KHÔNG khoá app
    const disabled = applyRemoteConfigGate(baseMaintenance, baseForceUpdate, '1.0.0');
    expect(disabled).toBe('none');
    expect(useFeatureFlagStore.getState().isForceUpdateRequired).toBe(false);

    // enabled = true và 1.0.0 < 1.2.0 -> khoá Force Update
    const locked = applyRemoteConfigGate(
      baseMaintenance,
      { ...baseForceUpdate, enabled: true },
      '1.0.0',
    );
    expect(locked).toBe('force_update');
    expect(useFeatureFlagStore.getState().isForceUpdateRequired).toBe(true);
    expect(useFeatureFlagStore.getState().requiredVersion).toBe('1.2.0');

    // enabled = true nhưng user đã lên 1.2.0 -> KHÔNG khoá
    const upToDate = applyRemoteConfigGate(
      baseMaintenance,
      { ...baseForceUpdate, enabled: true },
      '1.2.0',
    );
    expect(upToDate).toBe('none');
    expect(useFeatureFlagStore.getState().isForceUpdateRequired).toBe(false);
  });
});

describe('Firebase Analytics provider bridge', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setAnalyticsProvider(null);
  });

  afterEach(() => {
    setAnalyticsProvider(null);
  });

  test('forwards screen views, events, userId and reset to Firebase Analytics', () => {
    setupFirebaseAnalytics();

    analytics.trackScreen('HomeScreen');
    expect(firebaseAnalytics.logScreenView).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        screen_name: 'HomeScreen',
        screen_class: 'HomeScreen',
      }),
    );

    analytics.trackEvent('button-click!', { count: 1, ignored: null });
    expect(firebaseAnalytics.logEvent).toHaveBeenCalledWith(expect.anything(), 'button_click_', {
      count: 1,
    });

    analytics.setUserId('usr_77');
    expect(firebaseAnalytics.setUserId).toHaveBeenCalledWith(expect.anything(), 'usr_77');

    analytics.reset();
    expect(firebaseAnalytics.resetAnalyticsData).toHaveBeenCalled();
  });
});
