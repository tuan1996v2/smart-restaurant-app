import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms } from '@/theme/Responsive';

export const createDishThumbnailStyles = (theme: AppTheme) =>
  StyleSheet.create({
    placeholder: {
      backgroundColor: theme.inputBg,
      alignItems: 'center',
      justifyContent: 'center',
      padding: ms(8),
    },
    image: {
      width: '100%',
      height: '100%',
    },
  });
