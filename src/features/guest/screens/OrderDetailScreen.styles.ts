import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, s, vs } from '@/theme/Responsive';
import { Radius, Shadows, Spacing } from '@/theme/Tokens';

export const createOrderDetailStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    scrollContent: {
      padding: Spacing.lg,
      paddingBottom: vs(110),
      gap: vs(12),
    },
    summaryCard: {
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ms(16),
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(10),
      ...Shadows.sm,
    },
    rowBetween: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(8),
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: theme.divider,
      marginVertical: vs(4),
    },
    sectionTitle: {
      marginTop: vs(4),
    },
    itemCard: {
      backgroundColor: theme.card,
      borderRadius: Radius.md,
      padding: ms(14),
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(6),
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
      flexDirection: 'row',
      gap: s(10),
      ...Shadows.md,
    },
    footerBtn: {
      flex: 1,
    },
    loaderWrap: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
  });
