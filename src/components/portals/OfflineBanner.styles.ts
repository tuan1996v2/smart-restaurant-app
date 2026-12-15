import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { vs } from '@/theme/Responsive';
import { Spacing } from '@/theme/Tokens';

export const createOfflineBannerStyles = (theme: AppTheme) =>
  StyleSheet.create({
    banner: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 9990,
      backgroundColor: theme.error,
      paddingHorizontal: Spacing.lg,
      paddingBottom: vs(8),
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
