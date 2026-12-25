import { useMemo } from 'react';
import { ImageStyle, TextStyle, ViewStyle, useWindowDimensions } from 'react-native';
import { ThemeTokens, AppTheme } from './Colors';
import { useThemeStore } from '../store/useThemeStore';

type NamedStyles<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };
type ThemeKey = keyof typeof ThemeTokens;
type CachedStyleEntry = {
  sizeKey: string;
  styles: unknown;
};

const stylesCache = new WeakMap<
  (theme: AppTheme) => unknown,
  Partial<Record<ThemeKey, CachedStyleEntry>>
>();

export const useStyles = <T extends NamedStyles<T>>(factory: (theme: AppTheme) => T): T => {
  const mode = useThemeStore(state => state.mode);
  const { width, height } = useWindowDimensions();
  const sizeKey = `${Math.round(width)}x${Math.round(height)}`;

  return useMemo(() => {
    let byMode = stylesCache.get(factory);
    if (!byMode) {
      byMode = {};
      stylesCache.set(factory, byMode);
    }

    const existing = byMode[mode];
    if (!existing || existing.sizeKey !== sizeKey) {
      const theme = ThemeTokens[mode];
      byMode[mode] = {
        sizeKey,
        styles: factory(theme),
      };
    }

    return byMode[mode]!.styles as T;
  }, [mode, factory, sizeKey]);
};
