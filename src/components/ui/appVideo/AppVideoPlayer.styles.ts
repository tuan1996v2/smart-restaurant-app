import { StyleSheet } from 'react-native';
import { AppTheme } from '@/theme/Colors';
import { fs, ms, s, vs } from '@/theme/Responsive';

export const createAppVideoPlayerStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      width: '100%',
      height: vs(200),
      backgroundColor: '#000000',
      borderRadius: ms(12),
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: theme.border,
      position: 'relative',
    },
    video: {
      flex: 1,
      width: '100%',
      height: '100%',
    },
    loadingOverlay: {
      ...StyleSheet.absoluteFill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    loadingBadge: {
      paddingHorizontal: s(14),
      paddingVertical: vs(10),
      borderRadius: ms(24),
      backgroundColor: 'rgba(0, 0, 0, 0.55)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    errorOverlay: {
      ...StyleSheet.absoluteFill,
      backgroundColor: 'rgba(15, 23, 42, 0.92)',
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: s(20),
      gap: vs(8),
    },
    errorTitle: {
      color: '#FFFFFF',
      fontSize: fs(14),
      fontWeight: '700',
      textAlign: 'center',
    },
    errorMessage: {
      color: 'rgba(255, 255, 255, 0.72)',
      fontSize: fs(12),
      textAlign: 'center',
      lineHeight: vs(17),
    },
    retryButton: {
      marginTop: vs(4),
      paddingHorizontal: s(16),
      paddingVertical: vs(8),
      borderRadius: ms(20),
      backgroundColor: theme.primary,
    },
    retryButtonText: {
      color: '#FFFFFF',
      fontSize: fs(12),
      fontWeight: '700',
    },
  });
