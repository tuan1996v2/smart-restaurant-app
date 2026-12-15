import { StyleSheet } from 'react-native';
import { type AppTheme } from '@/theme/Colors';
import { fs, ms } from '@/theme/Responsive';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type AvatarStatus = 'online' | 'offline' | 'busy';

export const AVATAR_METRICS: Record<
  AvatarSize,
  { box: number; font: number; dot: number; dotBorder: number }
> = {
  xs: { box: ms(28), font: fs(11), dot: ms(8), dotBorder: 1.5 },
  sm: { box: ms(36), font: fs(13), dot: ms(10), dotBorder: 1.5 },
  md: { box: ms(46), font: fs(16), dot: ms(12), dotBorder: 2 },
  lg: { box: ms(58), font: fs(20), dot: ms(14), dotBorder: 2 },
  xl: { box: ms(76), font: fs(26), dot: ms(16), dotBorder: 2.5 },
};

const AVATAR_PALETTE = [
  '#4F46E5',
  '#0284C7',
  '#059669',
  '#D97706',
  '#DC2626',
  '#7C3AED',
  '#DB2777',
  '#0D9488',
];

export const pickAvatarColor = (seed: string): string => {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
};

export const getAvatarInitials = (name: string): string => {
  const clean = name.replace(/[^\p{L}\p{N}\s]/gu, '').trim();
  if (!clean) return 'U';
  const words = clean.split(/\s+/);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
};

export const createAppAvatarStyles = (theme: AppTheme) =>
  StyleSheet.create({
    wrapper: {
      position: 'relative',
      alignSelf: 'flex-start',
    },
    circle: {
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
    },
    image: {
      width: '100%',
      height: '100%',
    },
    initials: {
      color: '#FFFFFF',
      fontWeight: '800',
      includeFontPadding: false,
    },
    statusDot: {
      position: 'absolute',
      bottom: 0,
      right: 0,
      borderColor: theme.card,
    },
  });
