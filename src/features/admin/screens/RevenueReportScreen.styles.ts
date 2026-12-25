import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, s, vs } from '@/theme/Responsive';
import { Radius, ScreenLayout, Shadows } from '@/theme/Tokens';

export const createRevenueReportStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    scrollContent: {
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingTop: ScreenLayout.paddingTop,
      paddingBottom: ScreenLayout.paddingBottom,
      gap: ScreenLayout.gap,
      width: '100%',
    },
    scrollContentLandscape: {
      width: '100%',
    },
    landscapeSplit: {
      flexDirection: 'row',
      gap: ScreenLayout.rowGap,
      alignItems: 'flex-start',
    },
    landscapeLeft: {
      flex: 1,
      gap: ScreenLayout.gap,
    },
    landscapeRight: {
      flex: 1,
      gap: ScreenLayout.gap,
    },
    filterCard: {
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ScreenLayout.cardPadding,
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(8),
      ...Shadows.sm,
    },
    presetRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: s(6),
    },
    dateInputsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'flex-end',
      gap: s(8),
    },
    dateInputWrap: {
      flex: 1,
      minWidth: s(120),
      marginBottom: 0,
    },
    applyBtn: {
      minWidth: ms(82),
    },
    kpiRow: {
      flexDirection: 'row',
      gap: ScreenLayout.rowGap,
    },
    kpiCard: {
      flex: 1,
      minWidth: 0,
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ScreenLayout.cardPadding,
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(4),
      ...Shadows.sm,
    },
    sectionCard: {
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ScreenLayout.cardPadding,
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(8),
      ...Shadows.sm,
    },
    chartScrollContent: {
      gap: s(10),
      paddingVertical: vs(4),
      alignItems: 'flex-end',
    },
    chartBarCol: {
      width: ms(52),
      alignItems: 'center',
      gap: vs(4),
    },
    topItemRow: {
      paddingVertical: vs(6),
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.divider,
      gap: vs(5),
    },
    topItemRowLast: {
      borderBottomWidth: 0,
      paddingBottom: 0,
    },
    topItemHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(8),
    },
    rankBadge: {
      width: ms(26),
      height: ms(26),
      borderRadius: Radius.full,
      backgroundColor: theme.actionBg,
      borderWidth: 1,
      borderColor: theme.cardBorder,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    rankBadgeTop: {
      backgroundColor: theme.primary,
      borderColor: theme.primary,
    },
    topItemInfo: {
      flex: 1,
      minWidth: 0,
    },
    topItemStats: {
      alignItems: 'flex-end',
      flexShrink: 0,
    },
    methodCard: {
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ScreenLayout.cardPadding,
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(6),
      ...Shadows.sm,
    },
    rowBetween: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: ScreenLayout.rowGap,
    },
    loaderWrap: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
  });
