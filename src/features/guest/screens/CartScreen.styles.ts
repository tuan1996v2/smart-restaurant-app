import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { s, vs } from '@/theme/Responsive';
import { Radius, ScreenLayout, Shadows } from '@/theme/Tokens';

export const createCartStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    landscapeShell: {
      flex: 1,
      flexDirection: 'row',
      width: '100%',
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingTop: ScreenLayout.paddingTop,
      paddingBottom: ScreenLayout.paddingTop,
      gap: ScreenLayout.rowGap,
    },
    landscapeLeft: {
      flex: 1.5,
      minWidth: 0,
    },
    landscapeListContent: {
      paddingBottom: ScreenLayout.paddingBottom,
    },
    landscapeCartGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: ScreenLayout.rowGap,
    },
    landscapeCartCard: {
      flexBasis: '48.5%',
      flexGrow: 1,
      minWidth: 260,
    },
    landscapeSummaryPanel: {
      width: 340,
      flexGrow: 0,
      flexShrink: 0,
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ScreenLayout.cardPadding,
      borderWidth: 1,
      borderColor: theme.border,
      alignSelf: 'stretch',
      justifyContent: 'space-between',
      gap: ScreenLayout.gap,
      ...Shadows.sm,
    },
    landscapeSummaryTop: {
      gap: ScreenLayout.gap,
    },
    landscapeSummaryActions: {
      gap: ScreenLayout.gap,
    },
    scrollContent: {
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingTop: ScreenLayout.paddingTop,
      paddingBottom: vs(112),
      gap: ScreenLayout.gap,
      width: '100%',
    },
    tableBanner: {
      backgroundColor: theme.actionBg,
      borderRadius: Radius.md,
      padding: ScreenLayout.cardPadding,
      borderWidth: 1,
      borderColor: theme.actionBorder,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: ScreenLayout.rowGap,
    },
    tableBannerInfo: {
      flex: 1,
      gap: vs(2),
    },
    cartCard: {
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ScreenLayout.cardPadding,
      borderWidth: 1,
      borderColor: theme.border,
      gap: ScreenLayout.gap,
      ...Shadows.sm,
    },
    cartTopRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(12),
    },
    cartThumb: {
      width: 64,
      height: 64,
      borderRadius: Radius.lg,
      backgroundColor: theme.inputBg,
      flexShrink: 0,
    },
    cartThumbPhone: {
      width: 54,
      height: 54,
    },
    cartTitleWrap: {
      flex: 1,
      minWidth: 0,
      gap: vs(4),
    },
    qtyRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    qtyControl: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(12),
    },
    qtyButton: {
      width: s(36),
      height: s(36),
      borderRadius: Radius.md,
      backgroundColor: theme.actionBg,
      borderWidth: 1,
      borderColor: theme.actionBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    qtyButtonTablet: {
      width: 48,
      height: 48,
      borderRadius: Radius.lg,
    },
    noteContainer: {
      marginBottom: 0,
    },
    footerBar: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: theme.card,
      borderTopWidth: 1,
      borderTopColor: theme.border,
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingTop: vs(10),
      paddingBottom: vs(14),
      ...Shadows.md,
    },
    footerInner: {
      width: '100%',
      gap: ScreenLayout.gap,
    },
    totalRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: theme.divider,
    },
  });
