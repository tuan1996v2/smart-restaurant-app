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
    posterHero: {
      flex: 1,
      borderRadius: Radius.xl,
      padding: ms(16),
      borderWidth: 1.5,
      overflow: 'hidden',
      justifyContent: 'space-between',
      ...Shadows.sm,
    },
    posterBorderAvailable: {
      borderColor: 'rgba(99, 102, 241, 0.28)',
    },
    posterBorderOccupied: {
      borderColor: 'rgba(217, 119, 6, 0.30)',
    },
    posterBorderReserved: {
      borderColor: 'rgba(13, 148, 136, 0.28)',
    },
    posterBorderLocked: {
      borderColor: 'rgba(220, 38, 38, 0.30)',
    },
    posterDecorCircleTop: {
      position: 'absolute',
      top: -64,
      right: -48,
      width: 220,
      height: 220,
      borderRadius: 110,
      backgroundColor: 'rgba(255, 255, 255, 0.48)',
    },
    posterDecorCircleBottom: {
      position: 'absolute',
      bottom: -52,
      left: -40,
      width: 170,
      height: 170,
      borderRadius: 85,
      backgroundColor: 'rgba(255, 255, 255, 0.32)',
    },
    posterTopRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(8),
    },
    posterCaptionPill: {
      backgroundColor: 'rgba(255, 255, 255, 0.72)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.90)',
      paddingHorizontal: s(14),
      paddingVertical: vs(6),
      borderRadius: Radius.full,
    },
    posterPillDark: {
      backgroundColor: 'rgba(255, 255, 255, 0.14)',
      borderColor: 'rgba(255, 255, 255, 0.24)',
    },
    posterCodeCaption: {
      color: '#334155',
      fontSize: fs(13),
      fontWeight: '800',
      letterSpacing: 1.6,
      textTransform: 'uppercase',
    },
    posterCodeCenter: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: vs(4),
    },
    posterCodeText: {
      fontSize: fs(132),
      lineHeight: fs(144),
      fontWeight: '900',
      letterSpacing: 3,
      textAlign: 'center',
      width: '100%',
    },
    posterCodeAvailable: {
      color: '#3730A3',
    },
    posterCodeOccupied: {
      color: '#B45309',
    },
    posterCodeReserved: {
      color: '#0F766E',
    },
    posterCodeLocked: {
      color: '#B91C1C',
    },
    posterTextLight: {
      color: '#F8FAFC',
    },
    posterGlassFooter: {
      backgroundColor: 'rgba(255, 255, 255, 0.72)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.92)',
      borderRadius: Radius.lg,
      paddingHorizontal: ms(16),
      paddingVertical: vs(12),
      alignItems: 'center',
      gap: vs(4),
      ...Shadows.sm,
    },
    posterGlassFooterDark: {
      backgroundColor: 'rgba(15, 23, 42, 0.56)',
      borderColor: 'rgba(255, 255, 255, 0.18)',
    },
    posterTableName: {
      color: '#0F172A',
      fontSize: fs(26),
      lineHeight: fs(32),
      fontWeight: '900',
      textAlign: 'center',
    },
    posterTableMeta: {
      color: '#475569',
      fontSize: fs(16),
      lineHeight: fs(21),
      fontWeight: '600',
      textAlign: 'center',
    },
    posterTableMetaDark: {
      color: 'rgba(241, 245, 249, 0.85)',
    },
    posterActionWrap: {
      marginTop: vs(6),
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
