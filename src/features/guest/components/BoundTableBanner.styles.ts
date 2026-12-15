import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { fs, ms, s, vs } from '@/theme/Responsive';
import { Radius, Shadows } from '@/theme/Tokens';

export const createBoundTableBannerStyles = (theme: AppTheme) =>
  StyleSheet.create({
    bannerHero: {
      backgroundColor: theme.actionBg,
      borderRadius: Radius.xl,
      padding: ms(12),
      borderWidth: 2,
      borderColor: theme.primary,
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(12),
      ...Shadows.sm,
    },
    bannerHeroLocked: {
      backgroundColor: `${theme.error}12`,
      borderColor: theme.error,
    },
    codeHeroBadge: {
      minWidth: 94,
      paddingHorizontal: s(14),
      paddingVertical: vs(10),
      borderRadius: Radius.lg,
      backgroundColor: theme.primary,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    codeHeroBadgeLocked: {
      backgroundColor: theme.error,
    },
    codeHeroCaption: {
      color: 'rgba(255, 255, 255, 0.85)',
      fontSize: fs(10),
      fontWeight: '700',
      letterSpacing: 1,
      textTransform: 'uppercase',
    },
    codeHeroText: {
      color: '#FFFFFF',
      fontSize: fs(26),
      lineHeight: fs(30),
      fontWeight: '900',
      letterSpacing: 0.8,
    },
    infoWrap: {
      flex: 1,
      minWidth: 0,
      gap: vs(2),
    },
    statusRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: s(6),
      marginTop: vs(2),
    },
    compactBar: {
      backgroundColor: theme.actionBg,
      borderBottomWidth: 1.5,
      borderBottomColor: theme.primary,
      paddingHorizontal: s(8),
      paddingVertical: vs(6),
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: s(10),
    },
    compactLeft: {
      flex: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(8),
    },
    compactCodePill: {
      paddingHorizontal: s(10),
      paddingVertical: vs(4),
      borderRadius: Radius.md,
      backgroundColor: theme.primary,
      flexShrink: 0,
    },
    compactCodeText: {
      color: '#FFFFFF',
      fontSize: fs(16),
      fontWeight: '900',
      letterSpacing: 0.6,
    },
    compactTextWrap: {
      flex: 1,
      minWidth: 0,
    },
  });
