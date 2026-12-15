import { useMemo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function useSafeAreaPadding() {
  const safeArea = useSafeAreaInsets();

  return useMemo<StyleProp<ViewStyle>>(
    () => ({
      paddingTop: safeArea.top,
      paddingLeft: safeArea.left,
      paddingRight: safeArea.right,
      paddingBottom: safeArea.bottom,
    }),
    [safeArea.bottom, safeArea.left, safeArea.right, safeArea.top],
  );
}
