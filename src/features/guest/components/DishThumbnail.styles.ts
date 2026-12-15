import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';

export const createDishThumbnailStyles = (theme: AppTheme) =>
  StyleSheet.create({
    placeholder: {
      backgroundColor: theme.inputBg,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 8,
    },
    image: {
      width: '100%',
      height: '100%',
    },
  });
