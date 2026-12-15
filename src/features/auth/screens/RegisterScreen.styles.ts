import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, vs } from '@/theme/Responsive';
import { Radius, Shadows, Spacing } from '@/theme/Tokens';

export const createRegisterStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    scrollContent: {
      padding: Spacing.xl,
      paddingBottom: vs(40),
      gap: vs(16),
    },
    card: {
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: Spacing.xl,
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(12),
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
