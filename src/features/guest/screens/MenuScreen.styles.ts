import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, s, vs } from '@/theme/Responsive';
import { Radius, Shadows, Spacing } from '@/theme/Tokens';

export const createMenuStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    filterHeader: {
      paddingHorizontal: Spacing.lg,
      paddingTop: vs(10),
      paddingBottom: vs(8),
      gap: vs(10),
    },
    categoryRow: {
      flexDirection: 'row',
      gap: s(8),
      paddingVertical: vs(2),
    },
    listContent: {
      paddingHorizontal: Spacing.lg,
      paddingTop: vs(4),
      paddingBottom: vs(100),
    },
    itemCard: {
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ms(14),
      marginBottom: vs(10),
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(8),
      ...Shadows.sm,
    },
    itemCardSoldOut: {
      opacity: 0.65,
    },
    itemTopRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: s(8),
    },
    itemInfo: {
      flex: 1,
      gap: vs(4),
    },
    itemBottomRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: vs(4),
    },
    qtyControl: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(10),
    },
    qtyButton: {
      width: s(34),
      height: s(34),
      borderRadius: Radius.md,
      backgroundColor: theme.actionBg,
      borderWidth: 1,
      borderColor: theme.actionBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    qtyButtonDisabled: {
      backgroundColor: theme.disabled,
      borderColor: theme.disabled,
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
      paddingBottom: vs(16),
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: s(12),
      ...Shadows.md,
    },
    footerSummary: {
      flex: 1,
      gap: vs(2),
    },
    cartButton: {
      minWidth: s(140),
    },
    footerLoader: {
      paddingVertical: vs(16),
      alignItems: 'center',
    },
  });
