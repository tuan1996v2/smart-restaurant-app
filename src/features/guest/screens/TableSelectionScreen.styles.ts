import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, s, vs } from '@/theme/Responsive';
import { Radius, Shadows, Spacing } from '@/theme/Tokens';

export const createTableSelectionStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    filterSection: {
      paddingHorizontal: Spacing.lg,
      paddingTop: vs(10),
      paddingBottom: vs(6),
      gap: vs(8),
      backgroundColor: theme.background,
    },
    chipRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: s(8),
    },
    listContent: {
      paddingHorizontal: Spacing.md,
      paddingTop: vs(8),
      paddingBottom: vs(32),
    },
    cardWrapper: {
      flex: 1,
      padding: ms(6),
    },
    tableCard: {
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ms(14),
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(8),
      minHeight: vs(124),
      justifyContent: 'space-between',
      ...Shadows.sm,
    },
    tableCardSelected: {
      borderColor: theme.primary,
      borderWidth: 1.5,
      backgroundColor: theme.actionBg,
    },
    cardHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(6),
    },
    cardMeta: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: vs(4),
    },
    footerLoader: {
      paddingVertical: vs(16),
      alignItems: 'center',
    },
  });
