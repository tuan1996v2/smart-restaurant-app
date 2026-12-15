import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, s, vs } from '@/theme/Responsive';
import { Radius, ScreenLayout, Shadows } from '@/theme/Tokens';

export const createDeviceBindStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    scrollContent: {
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingTop: ScreenLayout.paddingTop,
      paddingBottom: ScreenLayout.paddingBottom,
      gap: ScreenLayout.gap,
      width: '100%',
    },
    scrollContentLandscape: {
      flexGrow: 1,
    },
    landscapeShell: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'stretch',
      gap: ScreenLayout.rowGap,
    },
    landscapeFormCard: {
      flex: 1.15,
      justifyContent: 'space-between',
    },
    helperColumn: {
      flex: 0.85,
      gap: ScreenLayout.gap,
      justifyContent: 'space-between',
    },
    card: {
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ScreenLayout.cardPadding,
      borderWidth: 1,
      borderColor: theme.border,
      gap: ScreenLayout.gap,
      ...Shadows.sm,
    },
    myStaffCodeBox: {
      backgroundColor: theme.actionBg,
      borderColor: theme.primary,
      borderWidth: 1,
      borderRadius: Radius.md,
      padding: ms(10),
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: s(8),
    },
    myStaffCodeInfo: {
      flex: 1,
      minWidth: 0,
    },
    forgotCodeCard: {
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ScreenLayout.cardPadding,
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(8),
      ...Shadows.sm,
    },
    inputCompact: {
      marginBottom: 0,
    },
    deviceMetaBox: {
      backgroundColor: theme.inputBg,
      borderRadius: Radius.md,
      padding: ms(10),
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(2),
    },
    conflictBanner: {
      backgroundColor: `${theme.warning}16`,
      borderColor: `${theme.warning}65`,
      borderWidth: 1,
      borderRadius: Radius.md,
      padding: ms(12),
      gap: vs(8),
    },
    forceModeBanner: {
      backgroundColor: `${theme.error}12`,
      borderColor: `${theme.error}50`,
      borderWidth: 1,
      borderRadius: Radius.md,
      padding: ms(10),
      gap: vs(2),
    },
    dualRow: {
      flexDirection: 'row',
      gap: s(8),
    },
    flexBtn: {
      flex: 1,
    },
  });
