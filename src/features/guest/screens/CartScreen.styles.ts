import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, s, vs } from '@/theme/Responsive';
import { Radius, Shadows, Spacing } from '@/theme/Tokens';

export const createCartStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    scrollContent: {
      padding: Spacing.lg,
      paddingBottom: vs(120),
      gap: vs(12),
    },
    tableBanner: {
      backgroundColor: theme.actionBg,
      borderRadius: Radius.md,
      padding: ms(12),
      borderWidth: 1,
      borderColor: theme.actionBorder,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(10),
    },
    cartCard: {
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ms(14),
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(10),
      ...Shadows.sm,
    },
    cartTopRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: s(8),
    },
    cartTitleWrap: {
      flex: 1,
      gap: vs(4),
    },
    qtyRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    qtyControl: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(10),
    },
    qtyButton: {
      width: s(32),
      height: s(32),
      borderRadius: Radius.md,
      backgroundColor: theme.actionBg,
      borderWidth: 1,
      borderColor: theme.actionBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    noteContainer: {
      marginBottom: 0,
    },
    footerBar: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: theme.card,
      borderTopWidth: 1,
      borderTopColor: theme.border,
      paddingHorizontal: Spacing.lg,
      paddingTop: vs(12),
      paddingBottom: vs(18),
      gap: vs(10),
      ...Shadows.md,
    },
    totalRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
  });
