import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, s, vs } from '@/theme/Responsive';
import { Radius, Shadows, Spacing } from '@/theme/Tokens';

export const createRevenueReportStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    scrollContent: {
      padding: Spacing.lg,
      paddingBottom: vs(40),
      gap: vs(12),
    },
    kpiRow: {
      flexDirection: 'row',
      gap: s(12),
    },
    kpiCard: {
      flex: 1,
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ms(16),
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(6),
      ...Shadows.sm,
    },
    sectionTitle: {
      marginTop: vs(6),
    },
    methodCard: {
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ms(16),
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(8),
      ...Shadows.sm,
    },
    rowBetween: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(8),
    },
    loaderWrap: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
  });
