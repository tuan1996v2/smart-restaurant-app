import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { vs } from '@/theme/Responsive';
import { Radius, Shadows, Spacing } from '@/theme/Tokens';

export const createLoginStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    scrollContent: {
      padding: Spacing.xl,
      paddingBottom: vs(40),
    },
    card: {
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: Spacing.xl,
      borderWidth: 1,
      borderColor: theme.border,
      ...Shadows.sm,
    },
    heading: {
      marginBottom: vs(6),
    },
    description: {
      marginBottom: vs(20),
    },
    primaryButton: {
      marginTop: vs(8),
    },
    secondaryButton: {
      marginTop: vs(14),
    },
    sessionRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: vs(10),
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.divider,
    },
    sessionValue: {
      maxWidth: '65%',
    },
    hintBox: {
      marginTop: vs(20),
      padding: Spacing.md,
      borderRadius: Radius.md,
      backgroundColor: theme.actionBg,
      borderWidth: 1,
      borderColor: theme.actionBorder,
    },
  });
