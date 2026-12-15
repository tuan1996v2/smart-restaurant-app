import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { ScreenName } from '@/navigation/types';
import { mmkvStorage, STORAGE_KEYS } from '@/storage/mmkv';
import { useNavigationStore } from './useNavigationStore';

export type OverlayKey = 'fpsHud' | 'themeSwitch' | 'crashButton' | 'networkButton';

export type ScreenOverlayRule = boolean | OverlayKey[];

// Mặc định tự động ẩn các nút nổi trên các màn hình full-screen / cần tối đa tầm nhìn
const DEFAULT_SCREEN_HIDDEN_MAP: Partial<Record<ScreenName, ScreenOverlayRule>> = {
  MapScreen: true,
  CameraScreen: true,
  VideoScreen: true,
  QrScanScreen: true,
  PhotoScreen: true,
};

interface DevOverlayState {
  fpsHud: boolean;
  themeSwitch: boolean;
  crashButton: boolean;
  networkButton: boolean;
  autoHideOnFullScreens: boolean;
  screenHiddenMap: Partial<Record<ScreenName, ScreenOverlayRule>>;

  setOverlayVisible: (key: OverlayKey, visible: boolean) => void;
  toggleOverlay: (key: OverlayKey) => void;
  setAllOverlays: (visible: boolean) => void;
  setAutoHideOnFullScreens: (enabled: boolean) => void;
  setScreenOverlaysHidden: (screen: ScreenName, rule: ScreenOverlayRule) => void;
}

export const useDevOverlayStore = create<DevOverlayState>()(
  persist(
    set => ({
      fpsHud: true,
      themeSwitch: true,
      crashButton: true,
      networkButton: true,
      autoHideOnFullScreens: true,
      screenHiddenMap: DEFAULT_SCREEN_HIDDEN_MAP,

      setOverlayVisible: (key, visible) =>
        set(state => (state[key] === visible ? state : { [key]: visible })),

      toggleOverlay: key => set(state => ({ [key]: !state[key] })),

      setAllOverlays: visible =>
        set({
          fpsHud: visible,
          themeSwitch: visible,
          crashButton: visible,
          networkButton: visible,
        }),

      setAutoHideOnFullScreens: enabled => set({ autoHideOnFullScreens: enabled }),

      setScreenOverlaysHidden: (screen, rule) =>
        set(state => ({
          screenHiddenMap: {
            ...state.screenHiddenMap,
            [screen]: rule,
          },
        })),
    }),
    {
      name: STORAGE_KEYS.DEV_OVERLAYS,
      storage: createJSONStorage(() => mmkvStorage),
      partialize: state => ({
        fpsHud: state.fpsHud,
        themeSwitch: state.themeSwitch,
        crashButton: state.crashButton,
        networkButton: state.networkButton,
        autoHideOnFullScreens: state.autoHideOnFullScreens,
        screenHiddenMap: state.screenHiddenMap,
      }),
    },
  ),
);

/**
 * Selector atomic kiểm tra một nút nổi có được phép hiển thị trên màn hình hiện tại hay không.
 * - Khi bị ẩn: component portal `return null` (0 render, 0 worklet/frame callback).
 */
export const useOverlayVisibility = (key: OverlayKey): boolean => {
  const isGlobalEnabled = useDevOverlayStore(state => state[key]);
  const autoHide = useDevOverlayStore(state => state.autoHideOnFullScreens);
  const currentScreen = useNavigationStore(state => state.currentScreen);
  const screenRule = useDevOverlayStore(state =>
    currentScreen ? state.screenHiddenMap[currentScreen] : undefined,
  );

  if (!isGlobalEnabled) return false;
  if (!autoHide || !currentScreen || !screenRule) return true;
  if (screenRule === true) return false;
  if (Array.isArray(screenRule)) return !screenRule.includes(key);
  return true;
};
