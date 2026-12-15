import { AppState, Platform } from 'react-native';
import {
  activate,
  fetchAndActivate,
  getRemoteConfig,
  getString,
  onConfigUpdate,
  type RemoteConfig,
} from '@react-native-firebase/remote-config';
import { BUILD_VERSION, IS_DEV } from '@/env';
import { observability } from '@/libs/observability';
import { useFeatureFlagStore } from '@/store/useFeatureFlagStore';
import analytics from '@/utils/analytics';
import logger from '@/utils/logger';
import { isVersionOutdated } from '@/utils/semver';

export const REMOTE_CONFIG_KEYS = {
  MAINTENANCE_CONFIG: 'maintenance_config',
  FORCE_UPDATE_CONFIG: 'force_update_config',
} as const;

export interface MaintenanceConfig {
  enabled: boolean;
  title: string;
  message: string;
}

export interface ForceUpdateConfig {
  enabled: boolean;
  minVersion: string;
  title: string;
  message: string;
  storeUrlIos: string;
  storeUrlAndroid: string;
}

export const DEFAULT_MAINTENANCE_CONFIG: MaintenanceConfig = {
  enabled: false,
  title: 'Hệ thống đang bảo trì',
  message: 'Hệ thống đang được bảo trì để nâng cấp dịch vụ. Vui lòng quay lại sau ít phút.',
};

export const DEFAULT_FORCE_UPDATE_CONFIG: ForceUpdateConfig = {
  enabled: false,
  minVersion: BUILD_VERSION || '1.0.0',
  title: 'Yêu cầu cập nhật ứng dụng',
  message:
    'Phiên bản hiện tại đã cũ. Vui lòng cập nhật lên phiên bản mới nhất để tiếp tục sử dụng.',
  storeUrlIos: 'https://apps.apple.com',
  storeUrlAndroid: 'https://play.google.com/store/apps/details?id=com.smartrestaurant.app',
};

export const REMOTE_CONFIG_DEFAULTS = {
  [REMOTE_CONFIG_KEYS.MAINTENANCE_CONFIG]: JSON.stringify(DEFAULT_MAINTENANCE_CONFIG),
  [REMOTE_CONFIG_KEYS.FORCE_UPDATE_CONFIG]: JSON.stringify(DEFAULT_FORCE_UPDATE_CONFIG),
};

export type ActiveGateType = 'maintenance' | 'force_update' | 'none';

export const parseJsonConfig = <T extends object>(raw: string, fallback: T): T => {
  if (!raw || !raw.trim()) {
    return fallback;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<T>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return fallback;
    }
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
};

export const applyRemoteConfigGate = (
  maintenance: MaintenanceConfig,
  forceUpdate: ForceUpdateConfig,
  currentVersion: string = BUILD_VERSION || '1.0.0',
): ActiveGateType => {
  const { setMaintenance, setForceUpdate } = useFeatureFlagStore.getState();

  if (maintenance.enabled) {
    setForceUpdate(false);
    setMaintenance(true, maintenance.message || undefined, maintenance.title || undefined);
    observability.addBreadcrumb('SYSTEM', 'Remote Config gate activated: maintenance', {
      currentVersion,
    });
    analytics.trackEvent('remote_config_gate_triggered', {
      gate_type: 'maintenance',
      current_version: currentVersion,
    });
    return 'maintenance';
  }

  if (forceUpdate.enabled && isVersionOutdated(currentVersion, forceUpdate.minVersion)) {
    const storeUrl = Platform.OS === 'ios' ? forceUpdate.storeUrlIos : forceUpdate.storeUrlAndroid;
    setMaintenance(false);
    setForceUpdate(true, {
      title: forceUpdate.title || undefined,
      message: forceUpdate.message || undefined,
      storeUrl: storeUrl || undefined,
      requiredVersion: forceUpdate.minVersion || undefined,
    });
    observability.addBreadcrumb('SYSTEM', 'Remote Config gate activated: force_update', {
      currentVersion,
      minVersion: forceUpdate.minVersion,
    });
    analytics.trackEvent('remote_config_gate_triggered', {
      gate_type: 'force_update',
      current_version: currentVersion,
      min_app_version: forceUpdate.minVersion,
    });
    return 'force_update';
  }

  // Mở khoá hoàn toàn khi cả maintenance.enabled = false và không cần force update
  setMaintenance(false);
  setForceUpdate(false);
  return 'none';
};

const readAndApply = (rc: RemoteConfig): ActiveGateType => {
  const maintenanceRaw = getString(rc, REMOTE_CONFIG_KEYS.MAINTENANCE_CONFIG);
  const forceUpdateRaw = getString(rc, REMOTE_CONFIG_KEYS.FORCE_UPDATE_CONFIG);
  const maintenance = parseJsonConfig(maintenanceRaw, DEFAULT_MAINTENANCE_CONFIG);
  const forceUpdate = parseJsonConfig(forceUpdateRaw, DEFAULT_FORCE_UPDATE_CONFIG);
  return applyRemoteConfigGate(maintenance, forceUpdate);
};

let activeRemoteConfig: RemoteConfig | null = null;

/**
 * Cho phép gọi thủ công (vd: nút "Kiểm tra lại" trên màn bảo trì) để fetch config mới nhất và mở khoá app ngay lập tức.
 */
export const refreshRemoteConfig = async (): Promise<ActiveGateType> => {
  try {
    const rc = activeRemoteConfig ?? getRemoteConfig();
    activeRemoteConfig = rc;
    await fetchAndActivate(rc);
    return readAndApply(rc);
  } catch (err) {
    logger.warn('[RemoteConfig] refreshRemoteConfig failed:', err);
    return 'none';
  }
};

/**
 * Khởi tạo Firebase Remote Config:
 * - Chỉ dùng 2 JSON keys gọn gàng: `maintenance_config` & `force_update_config`
 * - Tự động khoá/mở khoá app theo biến `enabled: true/false`
 * - Lắng nghe real-time (`onConfigUpdate`) & tự kiểm tra lại khi quay về foreground
 */
export const setupRemoteConfig = async (): Promise<() => void> => {
  let unsubscribeRealtime: (() => void) | undefined;
  let appStateSub: { remove: () => void } | undefined;

  try {
    const rc = getRemoteConfig();
    activeRemoteConfig = rc;
    rc.settings = {
      minimumFetchIntervalMillis: __DEV__ || IS_DEV ? 0 : 300_000,
      fetchTimeoutMillis: 15_000,
    };
    rc.defaultConfig = REMOTE_CONFIG_DEFAULTS;

    await refreshRemoteConfig();

    try {
      unsubscribeRealtime = onConfigUpdate(rc, {
        next: () => {
          activate(rc)
            .then(() => {
              readAndApply(rc);
            })
            .catch(err => {
              logger.warn('[RemoteConfig] realtime activate failed:', err);
            });
        },
        error: err => {
          logger.warn('[RemoteConfig] realtime listener error:', err);
        },
        complete: () => {},
      });
    } catch (err) {
      logger.warn('[RemoteConfig] onConfigUpdate unavailable:', err);
    }

    appStateSub = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        refreshRemoteConfig();
      }
    });
  } catch (err) {
    logger.warn('[RemoteConfig] setup failed:', err);
  }

  return () => {
    unsubscribeRealtime?.();
    appStateSub?.remove();
  };
};
