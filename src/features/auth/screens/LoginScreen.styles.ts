import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, s, vs } from '@/theme/Responsive';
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
      marginTop: vs(12),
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
      textAlign: 'right',
    },
    quickFillSection: {
      marginTop: vs(20),
      padding: ms(14),
      borderRadius: Radius.md,
      backgroundColor: theme.actionBg,
      borderWidth: 1,
      borderColor: theme.actionBorder,
      gap: vs(10),
    },
    quickFillRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: s(8),
    },
  });
