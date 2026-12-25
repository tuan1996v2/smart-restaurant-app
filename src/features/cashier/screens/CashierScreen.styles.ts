import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, s, vs } from '@/theme/Responsive';
import { Radius, ScreenLayout, Shadows } from '@/theme/Tokens';

export const createCashierStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    tabRow: {
      flexDirection: 'row',
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingTop: ScreenLayout.paddingTop,
      paddingBottom: vs(4),
      gap: ScreenLayout.rowGap,
      width: '100%',
    },
    filterRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingBottom: vs(4),
      gap: s(6),
      width: '100%',
    },
    listContent: {
      paddingHorizontal: ScreenLayout.paddingHorizontal - ScreenLayout.gridItemPadding,
      paddingTop: vs(2),
      paddingBottom: ScreenLayout.paddingBottom,
      width: '100%',
    },
    cardWrapper: {
      flex: 1,
      padding: ScreenLayout.gridItemPadding,
    },
    card: {
      flex: 1,
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ScreenLayout.cardPadding,
      borderWidth: 1,
      borderColor: theme.border,
      gap: ScreenLayout.gap,
      justifyContent: 'space-between',
      ...Shadows.sm,
    },
    rowBetween: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(8),
    },
    cardActions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: s(10),
      marginTop: vs(4),
    },
    actionBtn: {
      flex: 1,
      minWidth: 0,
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
