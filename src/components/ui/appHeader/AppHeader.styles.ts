import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, s, vs } from '@/theme/Responsive';
import { Radius, ScreenLayout, Shadows, Spacing } from '@/theme/Tokens';

export const createAppHeaderStyles = (theme: AppTheme) => {
  const isDark = theme.mode === 'dark';

  return StyleSheet.create({
    container: {
      backgroundColor: theme.headerBg,
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingBottom: vs(8),
    },
    bordered: {
      borderBottomWidth: 1,
      borderBottomColor: isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(148, 163, 184, 0.18)',
      ...Shadows.sm,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: ms(42),
    },
    leftSlot: {
      width: ms(42),
      alignItems: 'flex-start',
      justifyContent: 'center',
    },
    backButton: {
      width: ms(38),
      height: ms(38),
      borderRadius: Radius.full,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark ? 'rgba(30, 41, 59, 0.78)' : 'rgba(255, 255, 255, 0.90)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(148, 163, 184, 0.24)',
      ...Shadows.sm,
    },
    titleSlot: {
      flex: 1,
      minWidth: 0,
      paddingHorizontal: Spacing.sm,
    },
    titleSlotCentered: {
      alignItems: 'center',
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(6),
    },
    titleRowCentered: {
      justifyContent: 'center',
    },
    titleText: {
      flexShrink: 1,
      minWidth: 0,
    },
    titleBadge: {
      flexShrink: 0,
      backgroundColor: theme.primary,
      paddingHorizontal: s(8),
      paddingVertical: vs(2),
      borderRadius: Radius.full,
    },
    rightSlot: {
      minWidth: ms(40),
      alignItems: 'flex-end',
      justifyContent: 'center',
    },
  });
};
