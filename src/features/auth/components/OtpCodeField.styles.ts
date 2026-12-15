import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { fs, ms, s, vs } from '@/theme/Responsive';
import { Radius } from '@/theme/Tokens';

export const createOtpCodeFieldStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      gap: vs(10),
    },
    headerRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(8),
    },
    slotsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: s(8),
    },
    slot: {
      flex: 1,
      height: vs(50),
      borderRadius: Radius.md,
      borderWidth: 1.5,
      borderColor: theme.border,
      backgroundColor: theme.inputBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    slotActive: {
      borderColor: theme.primary,
      backgroundColor: theme.card,
    },
    slotFilled: {
      borderColor: theme.primary,
    },
    slotText: {
      fontSize: fs(20),
      fontWeight: '700',
      color: theme.text,
    },
    caret: {
      width: s(2),
      height: vs(20),
      borderRadius: ms(1),
      backgroundColor: theme.primary,
    },
    footerRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(8),
    },
    countdownRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(4),
    },
    countdownText: {
      fontSize: fs(12),
      color: theme.primary,
      fontWeight: '600',
    },
  });
