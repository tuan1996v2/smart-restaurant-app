import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { s, vs } from '@/theme/Responsive';
import { Radius, ScreenLayout, Shadows } from '@/theme/Tokens';

export const createStaffManagementStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    filterSection: {
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingTop: ScreenLayout.paddingTop,
      paddingBottom: vs(4),
      gap: vs(6),
      width: '100%',
    },
    chipRow: {
      flexDirection: 'row',
      gap: s(6),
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
    userInfo: {
      flex: 1,
      minWidth: 0,
      gap: vs(2),
    },
    cardActions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: s(8),
      marginTop: vs(4),
    },
    roleChipsWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: s(8),
    },
    sheetContent: {
      gap: vs(12),
      paddingBottom: vs(20),
    },
    inputCompact: {
      marginBottom: 0,
    },
    footerLoader: {
      paddingVertical: vs(16),
      alignItems: 'center',
    },
  });
