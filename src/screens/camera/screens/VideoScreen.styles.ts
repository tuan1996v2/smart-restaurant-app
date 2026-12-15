import { StyleSheet } from 'react-native';
import { fs, ms, s } from '@/theme/Responsive';

export const createVideoScreenStyles = () =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#000000',
    },
    video: {
      flex: 1,
      height: undefined,
      borderRadius: 0,
      borderWidth: 0,
    },
    topBar: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    actionsGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(8),
    },
    actionPill: {
      borderRadius: ms(18),
      overflow: 'hidden',
    },
    actionPillInner: {
      height: ms(36),
      paddingHorizontal: s(12),
      borderRadius: ms(18),
      alignItems: 'center',
      justifyContent: 'center',
    },
    actionPillText: {
      color: '#FFFFFF',
      fontSize: fs(12),
      fontWeight: '700',
      includeFontPadding: false,
    },
    closeButton: {
      width: ms(36),
      height: ms(36),
      borderRadius: ms(18),
      backgroundColor: 'rgba(0, 0, 0, 0.55)',
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
