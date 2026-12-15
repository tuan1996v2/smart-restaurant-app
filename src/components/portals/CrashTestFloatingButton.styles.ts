import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { fs, ms, s, vs } from '@/theme/Responsive';

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    wrapper: {
      position: 'absolute',
      bottom: vs(118),
      right: s(16),
      zIndex: 99999,
    },
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(6),
      paddingVertical: vs(5),
      paddingLeft: s(6),
      paddingRight: s(10),
      borderRadius: ms(20),
      borderWidth: 1,
      borderColor: '#EF444466',
      backgroundColor:
        theme.mode === 'dark' ? 'rgba(69, 10, 10, 0.92)' : 'rgba(254, 242, 242, 0.96)',
      shadowColor: '#EF4444',
      shadowOffset: { width: 0, height: vs(3) },
      shadowOpacity: 0.22,
      shadowRadius: ms(8),
      elevation: 6,
    },
    iconWrapper: {
      width: s(22),
      height: s(22),
      borderRadius: s(11),
      backgroundColor: '#EF444424',
      justifyContent: 'center',
      alignItems: 'center',
    },
    labelText: {
      fontSize: fs(10),
      fontWeight: '800',
      color: '#EF4444',
      letterSpacing: 0.5,
    },
  });
