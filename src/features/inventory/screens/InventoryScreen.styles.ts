import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, s, vs } from '@/theme/Responsive';
import { Radius, ScreenLayout, Shadows } from '@/theme/Tokens';

export const createInventoryStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    controlsWrap: {
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingTop: ScreenLayout.paddingTop,
      paddingBottom: vs(4),
      gap: vs(6),
    },
    tabsRow: {
      flexDirection: 'row',
      gap: ScreenLayout.rowGap,
    },
    tabBtn: {
      flex: 1,
      height: ms(38),
      borderRadius: Radius.full,
      backgroundColor: theme.inputBg,
      borderWidth: 1,
      borderColor: theme.border,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: s(10),
    },
    tabBtnActive: {
      backgroundColor: theme.primary,
      borderColor: theme.primary,
    },
    tabBtnAlertActive: {
      backgroundColor: theme.error,
      borderColor: theme.error,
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
      gap: vs(8),
      ...Shadows.sm,
    },
    cardLowStock: {
      borderColor: `${theme.error}75`,
      backgroundColor: `${theme.error}0E`,
    },
    rowBetween: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(8),
    },
    titleWrap: {
      flex: 1,
      minWidth: 0,
      gap: vs(2),
    },
    statsGrid: {
      flexDirection: 'row',
      backgroundColor: theme.inputBg,
      borderRadius: Radius.md,
      paddingHorizontal: ms(10),
      paddingVertical: vs(8),
      gap: s(8),
    },
    statsCol: {
      flex: 1,
      minWidth: 0,
      gap: vs(2),
    },
    cardActionsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: s(8),
      paddingTop: vs(6),
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.divider,
    },
    crudBtnsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(6),
    },
    sheetContent: {
      gap: vs(10),
      paddingBottom: vs(20),
    },
    sheetDualRow: {
      flexDirection: 'row',
      gap: s(8),
    },
    sheetHalfCol: {
      flex: 1,
      marginBottom: 0,
    },
    sheetInput: {
      marginBottom: 0,
    },
    presetsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: s(6),
    },
    currentStockCard: {
      backgroundColor: theme.inputBg,
      borderRadius: Radius.md,
      padding: ms(10),
      gap: vs(2),
    },
    footerLoader: {
      paddingVertical: vs(16),
      alignItems: 'center',
    },
  });
