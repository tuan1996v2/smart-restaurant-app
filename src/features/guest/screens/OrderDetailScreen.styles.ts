import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, s, vs } from '@/theme/Responsive';
import { Radius, ScreenLayout, Shadows } from '@/theme/Tokens';

export const createOrderDetailStyles = (theme: AppTheme) =>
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
      gap: ScreenLayout.gap,
    },
    landscapeItemsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: ScreenLayout.rowGap,
    },
    landscapeItemCard: {
      flexBasis: '48.5%',
      flexGrow: 1,
      minWidth: 250,
    },
    itemNameText: {
      flex: 1,
      minWidth: 0,
    },
    landscapeRightPanel: {
      width: 344,
      flexGrow: 0,
      flexShrink: 0,
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ScreenLayout.cardPadding,
      borderWidth: 1,
      borderColor: theme.border,
      gap: ScreenLayout.gap,
      alignSelf: 'stretch',
      justifyContent: 'space-between',
      ...Shadows.sm,
    },
    landscapeRightTop: {
      gap: ScreenLayout.gap,
    },
    landscapeActions: {
      gap: ScreenLayout.gap,
    },
    scrollContent: {
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingTop: ScreenLayout.paddingTop,
      paddingBottom: vs(108),
      gap: ScreenLayout.gap,
      width: '100%',
    },
    summaryCard: {
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ScreenLayout.cardPadding,
      borderWidth: 1,
      borderColor: theme.border,
      gap: ScreenLayout.gap,
      ...Shadows.sm,
    },
    rowBetween: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(8),
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: theme.divider,
      marginVertical: vs(4),
    },
    sectionTitle: {
      marginTop: vs(4),
    },
    itemCard: {
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ms(16),
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(8),
    },
    itemCardServed: {
      borderColor: `${theme.success}45`,
    },
    paymentRequestedBanner: {
      backgroundColor: `${theme.warning}16`,
      borderColor: `${theme.warning}60`,
      borderWidth: 1,
      borderRadius: Radius.lg,
      padding: ms(12),
      gap: vs(2),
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
      flexDirection: 'row',
      gap: ScreenLayout.rowGap,
    },
    footerBtn: {
      flex: 1,
    },
    loaderWrap: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
  });
