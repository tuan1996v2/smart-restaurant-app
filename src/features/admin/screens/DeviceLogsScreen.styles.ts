import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { s, vs } from '@/theme/Responsive';
import { Radius, ScreenLayout, Shadows } from '@/theme/Tokens';

export const createDeviceLogsStyles = (theme: AppTheme) =>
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
    listContent: {
      paddingHorizontal: ScreenLayout.paddingHorizontal - ScreenLayout.gridItemPadding,
      paddingTop: ScreenLayout.paddingTop,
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
      gap: vs(6),
      ...Shadows.sm,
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
  });
