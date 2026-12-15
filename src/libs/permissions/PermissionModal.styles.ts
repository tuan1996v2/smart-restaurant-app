import { StyleSheet } from 'react-native';
import { AppTheme } from '@/theme/Colors';
import { fs, ms, s, vs } from '@/theme/Responsive';

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    modalRoot: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    backdrop: {
      ...StyleSheet.absoluteFill,
      backgroundColor: 'rgba(15, 23, 42, 0.45)',
    },
    sheetWrap: {
      width: '100%',
      paddingHorizontal: s(10),
    },
    glassCard: {
      width: '100%',
      borderRadius: ms(28),
      overflow: 'hidden',
      borderWidth: 1,
      borderColor:
        theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.88)',
      backgroundColor:
        theme.mode === 'dark' ? 'rgba(22, 28, 42, 0.88)' : 'rgba(255, 255, 255, 0.90)',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: theme.mode === 'dark' ? 0.35 : 0.12,
      shadowRadius: ms(20),
      elevation: 16,
    },
    glassInnerHighlight: {
      paddingTop: vs(12),
      paddingHorizontal: s(22),
      paddingBottom: vs(20),
      alignItems: 'center',
    },
    handle: {
      width: s(38),
      height: vs(4),
      borderRadius: ms(2),
      backgroundColor: theme.textMuted + '45',
      marginBottom: vs(18),
    },
    iconWrapper: {
      width: ms(60),
      height: ms(60),
      borderRadius: ms(30),
      backgroundColor: theme.primary + '16',
      borderWidth: 1,
      borderColor: theme.primary + '26',
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: vs(14),
    },
    title: {
      fontSize: fs(18),
      fontWeight: '700',
      color: theme.text,
      textAlign: 'center',
      letterSpacing: -0.3,
      marginBottom: vs(8),
    },
    description: {
      fontSize: fs(14),
      color: theme.textSecondary,
      textAlign: 'center',
      lineHeight: vs(20),
      marginBottom: vs(22),
    },
    buttonContainer: {
      width: '100%',
      gap: vs(10),
    },
    confirmButton: {
      width: '100%',
      height: vs(48),
      borderRadius: ms(24),
      backgroundColor: theme.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    confirmButtonPressed: {
      opacity: 0.86,
      transform: [{ scale: 0.985 }],
    },
    confirmButtonText: {
      fontSize: fs(15),
      fontWeight: '700',
      color: '#FFFFFF',
      letterSpacing: -0.2,
    },
    cancelButton: {
      width: '100%',
      height: vs(44),
      borderRadius: ms(22),
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor:
        theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.05)',
    },
    cancelButtonPressed: {
      opacity: 0.72,
    },
    cancelButtonText: {
      fontSize: fs(14),
      fontWeight: '600',
      color: theme.textSecondary,
    },
  });
