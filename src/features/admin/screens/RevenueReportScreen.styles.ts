import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { vs } from '@/theme/Responsive';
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
      flex: 0.9,
      gap: ScreenLayout.gap,
    },
    landscapeRight: {
      flex: 1.1,
      gap: ScreenLayout.gap,
    },
    kpiRow: {
      flexDirection: 'row',
      gap: ScreenLayout.rowGap,
    },
    kpiCard: {
      flex: 1,
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ScreenLayout.cardPadding,
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(4),
      ...Shadows.sm,
    },
    sectionTitle: {
      marginTop: vs(2),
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
