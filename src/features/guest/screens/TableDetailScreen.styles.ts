import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, s, vs } from '@/theme/Responsive';
import { Radius, ScreenLayout, Shadows } from '@/theme/Tokens';

export const createTableDetailStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    loaderWrap: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    landscapeShell: {
      flex: 1,
      flexDirection: 'row',
      width: '100%',
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingTop: ScreenLayout.paddingTop,
      gap: ScreenLayout.rowGap,
    },
    landscapeLeftPanel: {
      width: 392,
      flexGrow: 0,
      flexShrink: 0,
    },
    landscapeLeftContent: {
      gap: ScreenLayout.gap,
      paddingBottom: ScreenLayout.paddingBottom,
    },
    landscapeRightPanel: {
      flex: 1,
      minWidth: 0,
      gap: vs(6),
    },
    landscapeRightListContent: {
      paddingBottom: ScreenLayout.paddingBottom,
    },
    phoneListContent: {
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingTop: ScreenLayout.paddingTop,
      paddingBottom: ScreenLayout.paddingBottom,
      width: '100%',
    },
    phoneListHeader: {
      gap: ScreenLayout.gap,
      marginBottom: vs(6),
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
    heroHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(10),
    },
    heroCodeBadge: {
      minWidth: s(58),
      paddingHorizontal: s(10),
      paddingVertical: vs(8),
      borderRadius: Radius.md,
      backgroundColor: theme.primary,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    orderTotalStrip: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: theme.inputBg,
      borderRadius: Radius.md,
      paddingHorizontal: ms(12),
      paddingVertical: vs(10),
      borderWidth: 1,
      borderColor: theme.border,
    },
    orderTotalRight: {
      alignItems: 'flex-end',
    },
    btnIconRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: s(8),
    },
    quickActionGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: s(8),
    },
    quickTile: {
      flexBasis: '48%',
      flexGrow: 1,
      minHeight: vs(66),
      borderRadius: Radius.lg,
      borderWidth: 1.5,
      paddingHorizontal: s(12),
      paddingVertical: vs(10),
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(10),
    },
    quickTileInfo: {
      backgroundColor: `${theme.info}12`,
      borderColor: `${theme.info}45`,
    },
    quickTileWarning: {
      backgroundColor: `${theme.warning}14`,
      borderColor: `${theme.warning}50`,
    },
    quickTileSuccess: {
      backgroundColor: `${theme.success}14`,
      borderColor: `${theme.success}50`,
    },
    tileIconBubble: {
      width: ms(38),
      height: ms(38),
      borderRadius: Radius.md,
      backgroundColor: theme.actionBg,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    tileBubblePrimary: {
      backgroundColor: `${theme.primary}18`,
    },
    tileBubbleInfo: {
      backgroundColor: `${theme.info}1F`,
    },
    tileBubbleWarning: {
      backgroundColor: `${theme.warning}22`,
    },
    tileBubbleSuccess: {
      backgroundColor: `${theme.success}22`,
    },
    tileBubbleDanger: {
      backgroundColor: `${theme.error}1F`,
    },
    statusSegmentRow: {
      flexDirection: 'row',
      gap: s(8),
    },
    statusSegmentBtn: {
      flex: 1,
      minHeight: vs(46),
      borderRadius: Radius.md,
      borderWidth: 1.5,
      borderColor: theme.border,
      backgroundColor: theme.inputBg,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: s(6),
      gap: s(6),
    },
    statusSegmentBtnActive: {
      borderColor: theme.primary,
      backgroundColor: theme.actionBg,
    },
    statusDot: {
      width: ms(9),
      height: ms(9),
      borderRadius: Radius.full,
    },
    dotAvailable: {
      backgroundColor: theme.success,
    },
    dotOccupied: {
      backgroundColor: theme.warning,
    },
    dotReserved: {
      backgroundColor: theme.info,
    },
    deviceHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(10),
    },
    subtleActionBtn: {
      minHeight: vs(44),
      borderRadius: Radius.md,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.inputBg,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: s(10),
      gap: s(6),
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
    paymentBanner: {
      backgroundColor: `${theme.warning}18`,
      borderColor: `${theme.warning}60`,
      borderWidth: 1,
      borderRadius: Radius.lg,
      padding: ms(12),
      gap: vs(2),
    },
    lockedBanner: {
      backgroundColor: `${theme.error}14`,
      borderColor: `${theme.error}50`,
      borderWidth: 1,
      borderRadius: Radius.lg,
      padding: ms(12),
      gap: vs(2),
    },
    dualActionRow: {
      flexDirection: 'row',
      gap: s(8),
    },
    flexBtn: {
      flex: 1,
    },
    itemsHeaderSection: {
      gap: vs(6),
    },
    sectionHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(8),
      flexWrap: 'wrap',
    },
    headerBadgesGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(6),
    },
    itemRowWrapper: {
      marginBottom: vs(6),
    },
    itemCardColWrapper: {
      flex: 1,
      padding: ScreenLayout.gridItemPadding,
    },
    itemCard: {
      backgroundColor: theme.card,
      borderRadius: Radius.md,
      paddingHorizontal: ms(10),
      paddingVertical: vs(8),
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(6),
      ...Shadows.sm,
    },
    itemCardReady: {
      borderColor: theme.primary,
      backgroundColor: theme.actionBg,
    },
    itemCardServed: {
      borderColor: `${theme.success}45`,
      opacity: 0.78,
    },
    itemCompactMain: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(10),
    },
    itemThumb: {
      width: 54,
      height: 54,
      borderRadius: Radius.md,
      backgroundColor: theme.inputBg,
      flexShrink: 0,
    },
    itemTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(6),
    },
    itemNameFlex: {
      flex: 1,
      minWidth: 0,
    },
    itemQtyPill: {
      paddingHorizontal: s(6),
      paddingVertical: vs(2),
      borderRadius: Radius.sm,
      backgroundColor: theme.actionBg,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    itemCompactActionBar: {
      alignItems: 'flex-end',
    },
    adminMenuRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(12),
      padding: ms(12),
      borderRadius: Radius.lg,
      backgroundColor: theme.inputBg,
      borderWidth: 1,
      borderColor: theme.border,
      minHeight: vs(56),
    },
    adminMenuRowDanger: {
      backgroundColor: `${theme.error}0A`,
      borderColor: `${theme.error}45`,
    },
    adminMenuLabel: {
      flex: 1,
    },
    sheetContent: {
      gap: vs(10),
    },
    sheetDualRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: s(8),
    },
    sheetCodeCol: {
      flex: 1.25,
      marginBottom: 0,
    },
    sheetCapacityCol: {
      flex: 0.75,
      marginBottom: 0,
    },
    sheetInputCompact: {
      marginBottom: 0,
    },
    sheetSectionLabel: {
      marginBottom: vs(4),
    },
    horizontalChipRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(6),
      paddingVertical: vs(1),
    },
    transferListContent: {
      gap: vs(8),
      paddingBottom: vs(8),
    },
    transferOptionCard: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: ms(12),
      borderRadius: Radius.lg,
      backgroundColor: theme.inputBg,
      borderWidth: 1,
      borderColor: theme.border,
      gap: s(10),
      minHeight: vs(56),
    },
    transferOptionInfo: {
      flex: 1,
      minWidth: 0,
      gap: vs(2),
    },
    sheetLoader: {
      paddingVertical: vs(24),
      alignItems: 'center',
    },
  });
