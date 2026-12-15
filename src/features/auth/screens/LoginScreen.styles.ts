import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, s, vs } from '@/theme/Responsive';
import { Radius, ScreenLayout, Shadows } from '@/theme/Tokens';

export const createLoginStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    scrollContent: {
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingTop: ScreenLayout.paddingTop,
      paddingBottom: ScreenLayout.paddingBottom,
      width: '100%',
    },
    card: {
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ScreenLayout.cardPadding,
      borderWidth: 1,
      borderColor: theme.border,
      ...Shadows.sm,
    },
    heading: {
      marginBottom: vs(4),
    },
    description: {
      marginBottom: vs(12),
    },
    primaryButton: {
      marginTop: vs(8),
    },
    secondaryButton: {
      marginTop: vs(8),
    },
    sessionRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: vs(10),
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.divider,
    },
    sessionValue: {
      maxWidth: '65%',
      textAlign: 'right',
    },
    quickFillSection: {
      marginTop: vs(20),
      padding: ms(14),
      borderRadius: Radius.md,
      backgroundColor: theme.actionBg,
      borderWidth: 1,
      borderColor: theme.actionBorder,
      gap: vs(10),
    },
    quickFillRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: s(8),
    },
  });
