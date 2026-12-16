import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { fs, ms, s, vs } from '@/theme/Responsive';
import { Radius, ScreenLayout, Shadows } from '@/theme/Tokens';

export const createProfileStyles = (theme: AppTheme) => {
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
      flex: 0.95,
      minHeight: 0,
    },
    landscapeRightCol: {
      flex: 1.05,
      minHeight: 0,
    },
    glassCard: {
      borderRadius: Radius.xl,
      padding: ms(16),
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.85)',
      gap: vs(12),
      ...Shadows.md,
    },
    glassCardFull: {
      flex: 1,
      justifyContent: 'space-between',
    },
    heroIdentityRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(12),
    },
    heroIdentityInfo: {
      flex: 1,
      minWidth: 0,
      gap: vs(3),
    },
    staffCodeCard: {
      backgroundColor: isDark ? 'rgba(15, 23, 42, 0.60)' : 'rgba(255, 255, 255, 0.82)',
      borderRadius: Radius.lg,
      padding: ms(14),
      borderWidth: 1,
      borderColor: isDark ? 'rgba(129, 140, 248, 0.35)' : 'rgba(99, 102, 241, 0.25)',
      gap: vs(6),
    },
    staffCodeRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: s(8),
    },
    staffCodeDigits: {
      flexShrink: 1,
      fontSize: fs(32),
      lineHeight: fs(40),
      fontWeight: '900',
      letterSpacing: 2,
      color: theme.primary,
    },
    formBlock: {
      gap: vs(12),
    },
    inputCompact: {
      marginBottom: 0,
    },
    securityActionsBlock: {
      gap: vs(8),
    },
    dualActionRow: {
      flexDirection: 'row',
      gap: s(10),
    },
    flexBtn: {
      flex: 1,
    },
    bigActionBtn: {
      height: ms(54),
    },
  });
};
