import { Appearance, type NativeEventSubscription } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { mmkvStorage, STORAGE_KEYS } from '@/storage/mmkv';

export type ThemePreference = 'light' | 'dark' | 'system';
export type ThemeMode = 'light' | 'dark';

interface ThemeState {
  themePreference: ThemePreference;
  mode: ThemeMode;
  setThemePreference: (pref: ThemePreference) => void;
  setMode: (mode: ThemeMode) => void;
}

const resolveMode = (pref: ThemePreference): ThemeMode => {
  if (pref === 'system') {
    const sys = Appearance.getColorScheme();
    return sys === 'dark' ? 'dark' : 'light';
  }
  return pref;
};

let appearanceSubscription: NativeEventSubscription | null = null;

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => {
      appearanceSubscription?.remove();
      appearanceSubscription = Appearance.addChangeListener(({ colorScheme }) => {
        if (get().themePreference === 'system') {
          const newMode: ThemeMode = colorScheme === 'dark' ? 'dark' : 'light';
          if (get().mode !== newMode) {
            set({ mode: newMode });
          }
        }
      });

      return {
        themePreference: 'system',
        mode: resolveMode('system'),
        setThemePreference: pref => {
          set({ themePreference: pref, mode: resolveMode(pref) });
        },
        setMode: mode => {
          set({ themePreference: mode, mode });
        },
      };
    },
    {
      name: STORAGE_KEYS.THEME,
      storage: createJSONStorage(() => mmkvStorage),
      partialize: state => ({ themePreference: state.themePreference }),
      onRehydrateStorage: () => state => {
        if (state) {
          state.setThemePreference(state.themePreference);
        }
      },
    },
  ),
);
