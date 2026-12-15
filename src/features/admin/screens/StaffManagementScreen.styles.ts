import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, s, vs } from '@/theme/Responsive';
import { Radius, Shadows, Spacing } from '@/theme/Tokens';

export const createStaffManagementStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    filterSection: {
      paddingHorizontal: Spacing.lg,
      paddingTop: vs(10),
      paddingBottom: vs(6),
      gap: vs(10),
    },
    chipRow: {
      flexDirection: 'row',
      gap: s(8),
    },
    listContent: {
      padding: Spacing.lg,
      paddingBottom: vs(40),
    },
    card: {
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ms(14),
      marginBottom: vs(12),
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(8),
      ...Shadows.sm,
    },
    rowBetween: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(8),
    },
    userInfo: {
      flex: 1,
      gap: vs(2),
    },
    cardActions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: s(8),
      marginTop: vs(4),
    },
    roleChipsWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: s(8),
    },
    sheetContent: {
      gap: vs(12),
      paddingBottom: vs(20),
    },
    inputCompact: {
      marginBottom: 0,
    },
    footerLoader: {
      paddingVertical: vs(16),
      alignItems: 'center',
    },
  });
