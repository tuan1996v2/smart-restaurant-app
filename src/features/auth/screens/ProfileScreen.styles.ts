import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { vs } from '@/theme/Responsive';
import { Radius, Shadows, Spacing } from '@/theme/Tokens';

export const createProfileStyles = (theme: AppTheme) =>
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
    rowBetween: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingBottom: vs(8),
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.divider,
    },
    inputCompact: {
      marginBottom: 0,
    },
    actionBtn: {
      marginTop: vs(4),
    },
  });
