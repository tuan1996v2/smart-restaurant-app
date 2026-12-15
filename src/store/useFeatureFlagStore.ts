import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { mmkvStorage, STORAGE_KEYS } from '@/storage/mmkv';

export type FeatureFlagMap = Record<string, boolean>;

interface FeatureFlagState {
  flags: FeatureFlagMap;
  isOffline: boolean;
  isMaintenanceMode: boolean;
  maintenanceTitle: string;
  maintenanceMessage: string;
  isForceUpdateRequired: boolean;
  forceUpdateTitle: string;
  forceUpdateMessage: string;
  requiredVersion: string;
  storeUrl: string;
  setFlags: (flags: FeatureFlagMap) => void;
  setFlag: (key: string, enabled: boolean) => void;
  setOffline: (offline: boolean) => void;
  setMaintenance: (enabled: boolean, message?: string, title?: string) => void;
  setForceUpdate: (
    required: boolean,
    options?: { title?: string; message?: string; storeUrl?: string; requiredVersion?: string },
  ) => void;
  resetRuntimeGates: () => void;
}

const DEFAULT_MAINTENANCE_TITLE = 'Hệ thống đang bảo trì';
const DEFAULT_MAINTENANCE_MSG =
  'Hệ thống đang được bảo trì định kỳ để nâng cấp chất lượng dịch vụ. Vui lòng quay lại sau ít phút.';

const DEFAULT_FORCE_UPDATE_TITLE = 'Yêu cầu cập nhật ứng dụng';
const DEFAULT_FORCE_UPDATE_MSG =
  'Phiên bản hiện tại đã cũ. Vui lòng cập nhật lên phiên bản mới nhất để tiếp tục sử dụng.';

export const useFeatureFlagStore = create<FeatureFlagState>()(
  persist(
    set => ({
      flags: {},
      isOffline: false,
      isMaintenanceMode: false,
      maintenanceTitle: DEFAULT_MAINTENANCE_TITLE,
      maintenanceMessage: DEFAULT_MAINTENANCE_MSG,
      isForceUpdateRequired: false,
      forceUpdateTitle: DEFAULT_FORCE_UPDATE_TITLE,
      forceUpdateMessage: DEFAULT_FORCE_UPDATE_MSG,
      requiredVersion: '',
      storeUrl: '',

      setFlags: nextFlags =>
        set(state => ({
          flags: { ...state.flags, ...nextFlags },
        })),

      setFlag: (key, enabled) =>
        set(state => ({
          flags: { ...state.flags, [key]: enabled },
        })),

      setOffline: offline => set({ isOffline: offline }),

      setMaintenance: (enabled, message, title) =>
        set(state => ({
          isMaintenanceMode: enabled,
          maintenanceTitle: title ?? state.maintenanceTitle,
          maintenanceMessage: message ?? state.maintenanceMessage,
        })),

      setForceUpdate: (required, options) =>
        set(state => ({
          isForceUpdateRequired: required,
          forceUpdateTitle: options?.title ?? state.forceUpdateTitle,
          forceUpdateMessage: options?.message ?? state.forceUpdateMessage,
          storeUrl: options?.storeUrl ?? state.storeUrl,
          requiredVersion: options?.requiredVersion ?? (required ? state.requiredVersion : ''),
        })),

      resetRuntimeGates: () =>
        set({
          isOffline: false,
          isMaintenanceMode: false,
          isForceUpdateRequired: false,
          requiredVersion: '',
        }),
    }),
    {
      name: STORAGE_KEYS.FEATURE_FLAGS,
      storage: createJSONStorage(() => mmkvStorage),
      // Chỉ persist flags (áp dụng 0ms khi mở app); runtime gates luôn lấy tươi từ server.
      partialize: state => ({ flags: state.flags }),
    },
  ),
);

/**
 * Granular selector hook đọc 1 feature flag cụ thể — không re-render khi flag khác đổi.
 */
export const useFeatureFlag = (key: string, defaultValue = false): boolean =>
  useFeatureFlagStore(state => state.flags[key] ?? defaultValue);
