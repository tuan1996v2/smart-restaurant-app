import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { s, vs } from '@/theme/Responsive';
import { Radius, Spacing } from '@/theme/Tokens';

export const createEmptyStateStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: Spacing.xxl,
      paddingVertical: vs(32),
    },
    iconWrap: {
      width: s(64),
      height: s(64),
      borderRadius: Radius.full,
      backgroundColor: theme.actionBg,
      borderWidth: 1,
      borderColor: theme.actionBorder,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: vs(16),
    },
    title: {
      marginBottom: vs(8),
    },
    description: {
      maxWidth: s(280),
      marginBottom: vs(20),
    },
    button: {
      minWidth: s(180),
      marginTop: vs(4),
    },
  });
