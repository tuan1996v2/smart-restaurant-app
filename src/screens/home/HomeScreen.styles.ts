import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, s, vs } from '@/theme/Responsive';
import { Radius, ScreenLayout, Shadows } from '@/theme/Tokens';

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    scrollContent: {
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingBottom: ScreenLayout.paddingBottom,
      gap: ScreenLayout.gap,
      width: '100%',
      flexGrow: 1,
    },
    scrollContentLandscape: {
      flex: 1,
      width: '100%',
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingBottom: ScreenLayout.paddingBottom,
      gap: ScreenLayout.gap,
    },
    headerRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingTop: 0,
      gap: ScreenLayout.rowGap,
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(8),
      flexShrink: 0,
    },
    headerTitleWrap: {
      flex: 1,
      minWidth: 0,
      gap: vs(2),
    },
    tabletDualRow: {
      flex: 1,
      minHeight: 0,
      flexDirection: 'row',
      alignItems: 'stretch',
      gap: ScreenLayout.rowGap,
    },
    tabletPaneGuest: {
      flex: 1,
      minHeight: 0,
    },
    tabletPaneStaff: {
      flex: 1,
      minHeight: 0,
    },
    guestSectionBodyLandscape: {
      flex: 1,
      minHeight: 0,
    },
    staffRoleScroll: {
      flex: 1,
      minHeight: 0,
    },
    kioskFeaturedGrid: {
      flex: 1,
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: s(8),
      alignContent: 'flex-start',
    },
    kioskDishTile: {
      width: '48.6%',
      height: vs(140),
      borderRadius: Radius.lg,
      overflow: 'hidden',
      backgroundColor: theme.inputBg,
      borderWidth: 1,
      borderColor: theme.border,
      justifyContent: 'flex-end',
      ...Shadows.sm,
    },
    kioskDishImage: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
    },
    kioskDishGlass: {
      margin: ms(5),
      paddingHorizontal: ms(8),
      paddingVertical: ms(6),
      borderRadius: Radius.md,
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.35)',
      gap: vs(2),
    },
    kioskOrderScroll: {
      flex: 1,
      minHeight: 0,
    },
    kioskOrderScrollCompact: {
      maxHeight: vs(260),
    },
    kioskOrderList: {
      gap: vs(6),
    },
    kioskOrderItemRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: theme.inputBg,
      borderRadius: Radius.md,
      borderWidth: 1,
      borderColor: theme.border,
      paddingHorizontal: ms(10),
      paddingVertical: vs(8),
      gap: s(8),
    },
    kioskOrderItemServed: {
      opacity: 0.78,
      borderColor: `${theme.success}45`,
    },
    kioskOrderThumb: {
      width: 44,
      height: 44,
      borderRadius: Radius.sm,
      backgroundColor: theme.card,
      flexShrink: 0,
    },
    kioskOrderItemInfo: {
      flex: 1,
      minWidth: 0,
      gap: vs(2),
    },
    kioskTotalBar: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingTop: vs(8),
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.divider,
    },
    staffBadgeGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(6),
      flexShrink: 0,
    },
    sectionCard: {
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ScreenLayout.cardPadding,
      borderWidth: 1,
      borderColor: theme.border,
      gap: ScreenLayout.gap,
      justifyContent: 'space-between',
      ...Shadows.sm,
    },
    sectionBody: {
      gap: vs(6),
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(6),
    },
    activeOrderBox: {
      backgroundColor: theme.actionBg,
      borderRadius: Radius.md,
      padding: ms(10),
      borderWidth: 1,
      borderColor: theme.actionBorder,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(8),
    },
    lockedBox: {
      backgroundColor: `${theme.error}12`,
      borderRadius: Radius.md,
      padding: ms(10),
      borderWidth: 1,
      borderColor: `${theme.error}45`,
      gap: vs(2),
    },
    unboundBox: {
      backgroundColor: theme.inputBg,
      borderRadius: Radius.md,
      padding: ms(10),
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(2),
    },
    activeOrderInfo: {
      flex: 1,
      gap: vs(2),
    },
    staffCardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(10),
    },
    staffInfo: {
      flex: 1,
      gap: vs(2),
    },
    roleGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: s(8),
    },
    roleTile: {
      flexBasis: '48%',
      flexGrow: 1,
      backgroundColor: theme.inputBg,
      borderRadius: Radius.md,
      padding: ms(12),
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(4),
      minHeight: vs(74),
      justifyContent: 'center',
    },
    utilityRow: {
      flexDirection: 'row',
      gap: s(8),
    },
    utilityBtn: {
      flex: 1,
    },
    footerVersion: {
      alignItems: 'center',
      paddingVertical: vs(4),
    },
  });

export default createStyles;
