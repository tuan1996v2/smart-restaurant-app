import { StyleSheet } from 'react-native';
import { AppTheme } from '@/theme/Colors';
import { fs, ms, s, vs } from '@/theme/Responsive';

export const createAppProgressBarStyles = (theme: AppTheme) =>
  StyleSheet.create({
    wrapper: {
      width: '100%',
      gap: vs(6),
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: s(8),
    },
    labelText: {
      flex: 1,
      fontSize: fs(12),
      fontWeight: '600',
      color: theme.textSecondary,
      includeFontPadding: false,
    },
    percentInput: {
      fontSize: fs(12),
      fontWeight: '700',
      color: theme.primary,
      textAlign: 'right',
      paddingVertical: 0,
      paddingHorizontal: 0,
      includeFontPadding: false,
      flexShrink: 0,
    },
    track: {
      width: '100%',
      height: vs(8),
      borderRadius: ms(999),
      backgroundColor: theme.divider,
      overflow: 'hidden',
    },
    fill: {
      width: '100%',
      height: '100%',
      borderRadius: ms(999),
      backgroundColor: theme.primary,
    },
  });
