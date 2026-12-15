import { StyleSheet } from 'react-native';
import { type AppTheme } from '@/theme/Colors';
import { fs, ms, s, vs } from '@/theme/Responsive';
import { type AtomSize } from '../appSwitch/AppSwitch.styles';

export const CHECKBOX_METRICS: Record<AtomSize, { box: number; radius: number; font: number }> = {
  sm: { box: ms(18), radius: ms(5), font: fs(11) },
  md: { box: ms(22), radius: ms(6), font: fs(13) },
  lg: { box: ms(26), radius: ms(8), font: fs(15) },
};

export const createAppCheckboxStyles = (theme: AppTheme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(10),
    },
    box: {
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.8,
    },
    checkmark: {
      color: '#FFFFFF',
      fontWeight: '900',
      includeFontPadding: false,
      lineHeight: undefined,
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
      marginTop: vs(1),
    },
    disabled: {
      opacity: 0.48,
    },
  });
