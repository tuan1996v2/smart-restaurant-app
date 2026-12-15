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
      width: 380,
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
    },
    landscapeRightContent: {
      gap: ScreenLayout.gap,
      paddingBottom: ScreenLayout.paddingBottom,
    },
    scrollContent: {
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingTop: ScreenLayout.paddingTop,
      paddingBottom: ScreenLayout.paddingBottom,
      gap: ScreenLayout.gap,
      width: '100%',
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
    rowBetween: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(10),
    },
    titleWrap: {
      flex: 1,
      gap: vs(4),
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: theme.divider,
    },
    metaGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: s(10),
    },
    metaPill: {
      backgroundColor: theme.inputBg,
      paddingHorizontal: s(12),
      paddingVertical: vs(8),
      borderRadius: Radius.lg,
      gap: vs(2),
    },
    paymentBanner: {
      backgroundColor: `${theme.warning}18`,
      borderColor: `${theme.warning}60`,
      borderWidth: 1,
      borderRadius: Radius.lg,
      padding: ms(14),
      gap: vs(4),
    },
    lockedBanner: {
      backgroundColor: `${theme.error}14`,
      borderColor: `${theme.error}50`,
      borderWidth: 1,
      borderRadius: Radius.lg,
      padding: ms(14),
      gap: vs(4),
    },
    deviceInfoBox: {
      backgroundColor: theme.inputBg,
      borderColor: theme.border,
      borderWidth: 1,
      borderRadius: Radius.md,
      padding: ms(10),
      gap: vs(2),
    },
    actionGroup: {
      gap: vs(10),
    },
    statusChipsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: s(10),
    },
    dualActionRow: {
      flexDirection: 'row',
      gap: s(10),
    },
    flexBtn: {
      flex: 1,
    },
    sectionHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(8),
    },
    itemCard: {
      backgroundColor: theme.card,
      borderRadius: Radius.xl,
      padding: ms(18),
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(10),
      ...Shadows.sm,
    },
    itemCardServed: {
      borderColor: `${theme.success}45`,
    },
    itemActionRow: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: s(8),
      paddingTop: vs(4),
    },
    sheetContent: {
      gap: vs(14),
    },
    sheetSectionLabel: {
      marginBottom: vs(4),
    },
    transferList: {
      maxHeight: vs(320),
    },
    transferListContent: {
      gap: vs(10),
      paddingBottom: vs(8),
    },
    transferOptionCard: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: ms(14),
      borderRadius: Radius.lg,
      backgroundColor: theme.inputBg,
      borderWidth: 1,
      borderColor: theme.border,
      gap: s(10),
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
