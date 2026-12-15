import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { s, vs } from '@/theme/Responsive';
import { Radius, ScreenLayout, Spacing } from '@/theme/Tokens';

export const createAppHeaderStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      backgroundColor: theme.card,
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingBottom: vs(8),
    },
    bordered: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.divider,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: vs(40),
    },
    leftSlot: {
      width: s(40),
      alignItems: 'flex-start',
      justifyContent: 'center',
    },
    backButton: {
      width: s(36),
      height: s(36),
      borderRadius: Radius.full,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.inputBg,
    },
    titleSlot: {
      flex: 1,
      paddingHorizontal: Spacing.sm,
    },
    titleSlotCentered: {
      alignItems: 'center',
    },
    rightSlot: {
      minWidth: s(40),
      alignItems: 'flex-end',
      justifyContent: 'center',
    },
  });
