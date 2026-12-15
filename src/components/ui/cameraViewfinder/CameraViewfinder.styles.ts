import { StyleSheet } from 'react-native';
import { AppTheme } from '@/theme/Colors';
import { s, vs } from '@/theme/Responsive';

export const SCAN_FRAME_SIZE = s(250);
export const DEFAULT_VIEWFINDER_HEIGHT = vs(400);

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    cameraContainer: {
      backgroundColor: theme.black,
      borderRadius: s(24),
      overflow: 'hidden',
      position: 'relative',
      alignSelf: 'center',
      width: '92%',
    },
    camera: {
      flex: 1,
    },
    scannerOverlay: {
      ...StyleSheet.absoluteFill,
      justifyContent: 'center',
      alignItems: 'center',
    },
    scannerFrame: {
      width: SCAN_FRAME_SIZE,
      height: SCAN_FRAME_SIZE,
      borderWidth: 1,
      borderColor: theme.primary + '80',
      borderRadius: s(24),
      backgroundColor: theme.primary + '0D',
      overflow: 'hidden',
    },
    scanLine: {
      width: '100%',
      height: vs(2),
      backgroundColor: theme.primary,
      shadowColor: theme.primary,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.8,
      shadowRadius: s(10),
      elevation: 5,
    },
  });

export default createStyles;
