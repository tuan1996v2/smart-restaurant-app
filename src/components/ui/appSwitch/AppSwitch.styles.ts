import { StyleSheet } from 'react-native';
import { type AppTheme } from '@/theme/Colors';
import { fs, ms, s, vs } from '@/theme/Responsive';

export type AtomSize = 'sm' | 'md' | 'lg';

export const SWITCH_METRICS: Record<
  AtomSize,
  { width: number; height: number; thumb: number; padding: number }
> = {
  sm: { width: ms(38), height: ms(22), thumb: ms(16), padding: ms(3) },
  md: { width: ms(48), height: ms(28), thumb: ms(22), padding: ms(3) },
  lg: { width: ms(58), height: ms(34), thumb: ms(28), padding: ms(3) },
};

export const createAppSwitchStyles = (theme: AppTheme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: s(12),
    },
    labelGroup: {
      flex: 1,
    },
    label: {
      fontSize: fs(14),
      fontWeight: '600',
      color: theme.text,
    },
    description: {
      fontSize: fs(12),
      color: theme.textSecondary,
      marginTop: vs(2),
    },
    track: {
      justifyContent: 'center',
    },
    thumb: {
      backgroundColor: '#FFFFFF',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.22,
      shadowRadius: 2.5,
      elevation: 2,
    },
    disabled: {
      opacity: 0.48,
    },
  });
