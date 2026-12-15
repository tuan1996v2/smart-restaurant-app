import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, vs } from '@/theme/Responsive';
import { Radius, ScreenLayout, Shadows } from '@/theme/Tokens';

export const createRegisterStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    scrollContent: {
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingTop: ScreenLayout.paddingTop,
      paddingBottom: ScreenLayout.paddingBottom,
      gap: ScreenLayout.gap,
      width: '100%',
    },
    card: {
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ScreenLayout.cardPadding,
      borderWidth: 1,
      borderColor: theme.border,
      gap: ScreenLayout.gap,
      ...Shadows.sm,
    },
    inputCompact: {
      marginBottom: 0,
    },
    otpBanner: {
      backgroundColor: theme.actionBg,
      borderRadius: Radius.md,
      padding: ms(12),
      borderWidth: 1,
      borderColor: theme.actionBorder,
      gap: vs(4),
    },
    secondaryBtn: {
      marginTop: vs(4),
    },
  });
