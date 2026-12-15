import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, s, vs } from '@/theme/Responsive';
import { Radius, Shadows, Spacing } from '@/theme/Tokens';

export const createCashierStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    tabRow: {
      flexDirection: 'row',
      paddingHorizontal: Spacing.lg,
      paddingTop: vs(10),
      paddingBottom: vs(6),
      gap: s(10),
    },
    filterRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      paddingHorizontal: Spacing.lg,
      paddingBottom: vs(8),
      gap: s(8),
    },
    listContent: {
      padding: Spacing.lg,
      paddingBottom: vs(40),
    },
    card: {
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ms(14),
      marginBottom: vs(12),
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
    cardActions: {
      flexDirection: 'row',
      gap: s(10),
      marginTop: vs(4),
    },
    actionBtn: {
      flex: 1,
    },
    sheetContent: {
      gap: vs(12),
      paddingBottom: vs(20),
    },
    methodRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: s(8),
    },
    inputRow: {
      flexDirection: 'row',
      gap: s(10),
    },
    halfInput: {
      flex: 1,
      marginBottom: 0,
    },
    summaryBox: {
      backgroundColor: theme.inputBg,
      borderRadius: Radius.md,
      padding: ms(12),
      gap: vs(6),
    },
    footerLoader: {
      paddingVertical: vs(16),
      alignItems: 'center',
    },
  });
