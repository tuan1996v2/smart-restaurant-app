import { useMemo } from 'react';
import { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { ThemeTokens, AppTheme } from './Colors';
import { useThemeStore } from '../store/useThemeStore';

type NamedStyles<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };
type ThemeKey = keyof typeof ThemeTokens;

const stylesCache = new WeakMap<(theme: AppTheme) => unknown, Partial<Record<ThemeKey, unknown>>>();

export const useStyles = <T extends NamedStyles<T>>(factory: (theme: AppTheme) => T): T => {
  const mode = useThemeStore(state => state.mode);

  return useMemo(() => {
    let byMode = stylesCache.get(factory);
    if (!byMode) {
      byMode = {};
      stylesCache.set(factory, byMode);
    }

    if (!byMode[mode]) {
      const theme = ThemeTokens[mode];
      byMode[mode] = factory(theme);
    }

    return byMode[mode] as T;
  }, [mode, factory]);
};
