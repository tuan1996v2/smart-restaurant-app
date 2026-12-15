import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, s, vs } from '@/theme/Responsive';
import { Radius, Shadows, Spacing } from '@/theme/Tokens';

export const createKitchenStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    listContent: {
      padding: Spacing.lg,
      paddingBottom: vs(40),
    },
    orderCard: {
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ms(14),
      marginBottom: vs(12),
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(10),
      ...Shadows.sm,
    },
    orderHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(8),
    },
    orderTitleWrap: {
      flex: 1,
      gap: vs(2),
    },
    itemsContainer: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.divider,
      paddingTop: vs(10),
      gap: vs(10),
    },
    itemRow: {
      backgroundColor: theme.inputBg,
      borderRadius: Radius.md,
      padding: ms(12),
      gap: vs(8),
    },
    itemTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(8),
    },
    itemInfo: {
      flex: 1,
      gap: vs(2),
    },
    actionRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: s(8),
    },
    footerLoader: {
      paddingVertical: vs(16),
      alignItems: 'center',
    },
  });
