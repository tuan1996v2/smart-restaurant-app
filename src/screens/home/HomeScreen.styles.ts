import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, s, vs } from '@/theme/Responsive';
import { Radius, Shadows, Spacing } from '@/theme/Tokens';

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    scrollContent: {
      paddingHorizontal: Spacing.lg,
      paddingBottom: vs(40),
      gap: vs(16),
    },
    headerRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingTop: vs(12),
      gap: s(12),
    },
    headerTitleWrap: {
      flex: 1,
      gap: vs(2),
    },
    sectionCard: {
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ms(16),
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(12),
      ...Shadows.sm,
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(8),
    },
    activeOrderBox: {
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
    activeOrderInfo: {
      flex: 1,
      gap: vs(2),
    },
    staffCardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(12),
    },
    staffInfo: {
      flex: 1,
      gap: vs(2),
    },
    roleGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: s(10),
    },
    roleTile: {
      width: '48%',
      backgroundColor: theme.inputBg,
      borderRadius: Radius.md,
      padding: ms(14),
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(6),
    },
    utilityRow: {
      flexDirection: 'row',
      gap: s(10),
    },
    utilityBtn: {
      flex: 1,
    },
    footerVersion: {
      alignItems: 'center',
      paddingVertical: vs(8),
    },
  });

export default createStyles;
