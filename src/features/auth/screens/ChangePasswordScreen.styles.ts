import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { Radius, ScreenLayout, Shadows } from '@/theme/Tokens';

export const createChangePasswordStyles = (theme: AppTheme) =>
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
  });
