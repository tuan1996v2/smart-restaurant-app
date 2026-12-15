import { StyleSheet } from 'react-native';
import { type AppTheme } from '@/theme/Colors';
import { fs, ms, s, vs } from '@/theme/Responsive';
import { type AtomSize } from '../appSwitch/AppSwitch.styles';

export type TagVariant = 'soft' | 'solid' | 'outline';
export type TagTone = 'primary' | 'success' | 'warning' | 'error' | 'neutral';

export const TAG_SIZE_METRICS: Record<
  AtomSize,
  { padH: number; padV: number; radius: number; font: number }
> = {
  sm: { padH: s(8), padV: vs(3), radius: ms(8), font: fs(11) },
  md: { padH: s(11), padV: vs(5), radius: ms(12), font: fs(12) },
  lg: { padH: s(14), padV: vs(7), radius: ms(16), font: fs(14) },
};

export const resolveTagColors = (
  theme: AppTheme,
  tone: TagTone,
  variant: TagVariant,
  selected: boolean,
) => {
  const effectiveVariant: TagVariant = selected ? 'solid' : variant;
  let accent = theme.primary;
  if (tone === 'success') accent = theme.success;
  else if (tone === 'warning') accent = theme.warning;
  else if (tone === 'error') accent = theme.error;
  else if (tone === 'neutral') accent = theme.textSecondary;

  if (effectiveVariant === 'solid') {
    return {
      bg: tone === 'neutral' ? theme.text : accent,
      border: tone === 'neutral' ? theme.text : accent,
      text: tone === 'neutral' ? theme.card : '#FFFFFF',
    };
  }
  if (effectiveVariant === 'outline') {
    return {
      bg: 'transparent',
      border: tone === 'neutral' ? theme.border : accent,
      text: tone === 'neutral' ? theme.text : accent,
    };
  }
  // soft
  return {
    bg: tone === 'neutral' ? theme.background : accent + '1C',
    border: tone === 'neutral' ? theme.border : accent + '40',
    text: tone === 'neutral' ? theme.text : accent,
  };
};

export const createAppTagStyles = () =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      borderWidth: 1,
      gap: s(5),
    },
    label: {
      fontWeight: '700',
      includeFontPadding: false,
    },
    removeBtn: {
      paddingLeft: s(2),
      justifyContent: 'center',
      alignItems: 'center',
    },
    removeText: {
      fontWeight: '800',
      includeFontPadding: false,
    },
  });
