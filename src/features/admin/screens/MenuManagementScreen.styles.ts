import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, s, vs } from '@/theme/Responsive';
import { Radius, ScreenLayout, Shadows } from '@/theme/Tokens';

export const createMenuManageStyles = (theme: AppTheme) =>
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
    },
    tabBtnActive: {
      backgroundColor: theme.primary,
      borderColor: theme.primary,
    },
    chipRow: {
      flexDirection: 'row',
      gap: s(6),
      paddingVertical: vs(1),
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
      padding: ms(10),
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(8),
      ...Shadows.sm,
    },
    cardSoldOut: {
      borderColor: `${theme.error}45`,
      backgroundColor: `${theme.error}08`,
    },
    itemTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(10),
    },
    thumb: {
      width: ms(54),
      height: ms(54),
      borderRadius: Radius.md,
      backgroundColor: theme.inputBg,
      flexShrink: 0,
    },
    itemInfo: {
      flex: 1,
      minWidth: 0,
      gap: vs(2),
    },
    itemMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: s(8),
    },
    statusToggleWrap: {
      alignItems: 'flex-end',
      gap: vs(3),
      flexShrink: 0,
    },
    cardActionsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: s(8),
      paddingTop: vs(6),
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.divider,
    },
    catCard: {
      flex: 1,
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ScreenLayout.cardPadding,
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(8),
      ...Shadows.sm,
    },
    catRowBetween: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(8),
    },
    catInfo: {
      flex: 1,
      minWidth: 0,
      gap: vs(2),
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
    sheetLabel: {
      marginBottom: vs(4),
    },
    switchRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: vs(4),
    },
    footerLoader: {
      paddingVertical: vs(16),
      alignItems: 'center',
    },
  });
