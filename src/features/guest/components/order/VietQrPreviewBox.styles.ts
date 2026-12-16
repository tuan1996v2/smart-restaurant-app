import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, s, vs } from '@/theme/Responsive';
import { Radius, Shadows } from '@/theme/Tokens';

export const createVietQrStyles = (theme: AppTheme) =>
  StyleSheet.create({
    box: {
      backgroundColor: theme.inputBg,
      borderRadius: Radius.lg,
      padding: ms(12),
      borderWidth: 1,
      borderColor: theme.cardBorder,
      alignItems: 'center',
      gap: vs(8),
      ...Shadows.sm,
    },
    qrFrame: {
      width: ms(196),
      height: ms(196),
      borderRadius: Radius.md,
      backgroundColor: theme.white,
      padding: ms(8),
      borderWidth: 1,
      borderColor: theme.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    qrImage: {
      width: '100%',
      height: '100%',
    },
    amountText: {
      textAlign: 'center',
    },
    metaList: {
      width: '100%',
      gap: vs(4),
      paddingTop: vs(4),
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.divider,
    },
    metaRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(8),
    },
    metaValueWrap: {
      flex: 1,
      flexDirection: 'row',
      justifyContent: 'flex-end',
      alignItems: 'center',
      gap: s(6),
    },
    loaderWrap: {
      paddingVertical: vs(28),
      alignItems: 'center',
      justifyContent: 'center',
      gap: vs(8),
    },
    sheetBody: {
      gap: vs(12),
      paddingBottom: vs(16),
    },
  });
