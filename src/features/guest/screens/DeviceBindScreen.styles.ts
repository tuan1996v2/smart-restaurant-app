import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { fs, ms, s, vs } from '@/theme/Responsive';
import { Radius, ScreenLayout, Shadows } from '@/theme/Tokens';

export const createDeviceBindStyles = (theme: AppTheme) => {
  const isDark = theme.mode === 'dark';

  return StyleSheet.create({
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
    landscapeRoot: {
      flex: 1,
      flexDirection: 'row',
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingTop: ScreenLayout.paddingTop,
      paddingBottom: ScreenLayout.paddingBottom,
      gap: ScreenLayout.rowGap,
      width: '100%',
    },
    landscapeLeftCol: {
      flex: 1.15,
      minHeight: 0,
    },
    landscapeRightCol: {
      flex: 0.85,
      minHeight: 0,
      gap: ScreenLayout.gap,
    },
    glassFormCard: {
      flex: 1,
      borderRadius: Radius.xl,
      padding: ms(16),
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.85)',
      justifyContent: 'space-between',
      gap: vs(12),
      ...Shadows.md,
    },
    phoneCard: {
      borderRadius: Radius.xl,
      padding: ms(14),
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.85)',
      gap: vs(12),
      ...Shadows.sm,
    },
    formTopBlock: {
      gap: vs(12),
    },
    titleBlock: {
      gap: vs(4),
    },
    inputsGridRow: {
      flexDirection: 'row',
      gap: s(12),
      alignItems: 'flex-start',
    },
    compactInputBox: {
      flex: 1,
      gap: vs(6),
    },
    compactInputInner: {
      height: ms(70),
      borderRadius: Radius.lg,
      backgroundColor: isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(255, 255, 255, 0.92)',
      borderWidth: 1.5,
      borderColor: isDark ? 'rgba(129, 140, 248, 0.35)' : 'rgba(99, 102, 241, 0.28)',
      paddingHorizontal: s(12),
      justifyContent: 'center',
      alignItems: 'center',
    },
    bigCodeInputText: {
      width: '100%',
      textAlign: 'center',
      fontSize: fs(30),
      fontWeight: '800',
      letterSpacing: 3,
      color: theme.text,
      paddingVertical: 0,
    },
    unboundSection: {
      gap: vs(6),
    },
    quickTablesWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: s(8),
    },
    quickTableChip: {
      minWidth: ms(78),
      height: ms(50),
      paddingHorizontal: s(14),
      borderRadius: Radius.md,
      backgroundColor: isDark ? 'rgba(30, 41, 59, 0.85)' : 'rgba(255, 255, 255, 0.92)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(148, 163, 184, 0.28)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    quickTableChipActive: {
      backgroundColor: theme.primary,
      borderColor: theme.primary,
    },
    myStaffCodeBox: {
      backgroundColor: isDark ? 'rgba(99, 102, 241, 0.18)' : 'rgba(99, 102, 241, 0.10)',
      borderColor: theme.primary,
      borderWidth: 1,
      borderRadius: Radius.lg,
      padding: ms(12),
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: s(10),
    },
    myStaffCodeInfo: {
      flex: 1,
      minWidth: 0,
      gap: vs(2),
    },
    conflictBanner: {
      backgroundColor: `${theme.warning}16`,
      borderColor: `${theme.warning}65`,
      borderWidth: 1,
      borderRadius: Radius.lg,
      padding: ms(12),
      gap: vs(8),
    },
    forceModeBanner: {
      backgroundColor: `${theme.error}12`,
      borderColor: `${theme.error}50`,
      borderWidth: 1,
      borderRadius: Radius.lg,
      padding: ms(12),
      gap: vs(3),
    },
    dualRow: {
      flexDirection: 'row',
      gap: s(10),
    },
    flexBtn: {
      flex: 1,
    },
    bigSubmitBtn: {
      height: ms(64),
    },
    posterGlassCard: {
      flex: 1,
      borderRadius: Radius.xl,
      padding: ms(16),
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.85)',
      justifyContent: 'space-between',
      gap: vs(10),
      ...Shadows.md,
    },
    posterHeroCenter: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: vs(10),
      gap: vs(6),
    },
    posterCodePill: {
      paddingHorizontal: s(20),
      paddingVertical: vs(4),
      borderRadius: Radius.full,
      backgroundColor: isDark ? 'rgba(15, 23, 42, 0.55)' : 'rgba(255, 255, 255, 0.78)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(99, 102, 241, 0.25)',
    },
    posterCodeText: {
      fontSize: fs(88),
      lineHeight: fs(96),
      fontWeight: '900',
      letterSpacing: 4,
      color: theme.primary,
      textAlign: 'center',
    },
    guideBox: {
      backgroundColor: isDark ? 'rgba(15, 23, 42, 0.55)' : 'rgba(255, 255, 255, 0.76)',
      borderRadius: Radius.lg,
      padding: ms(12),
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(148, 163, 184, 0.22)',
      gap: vs(6),
    },
    deviceMetaBox: {
      backgroundColor: isDark ? 'rgba(15, 23, 42, 0.65)' : 'rgba(255, 255, 255, 0.82)',
      borderRadius: Radius.lg,
      padding: ms(12),
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(148, 163, 184, 0.22)',
      gap: vs(2),
    },
  });
};
