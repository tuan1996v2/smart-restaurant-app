import { StyleSheet } from 'react-native';
import { AppTheme } from '@/theme/Colors';
import { fs, ms, s, vs } from '@/theme/Responsive';

export const createWebViewScreenStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    headerChip: {
      height: ms(32),
      paddingHorizontal: s(10),
      borderRadius: ms(16),
      backgroundColor: theme.primary + '16',
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerChipText: {
      fontSize: fs(11),
      fontWeight: '700',
      color: theme.primary,
      includeFontPadding: false,
    },
    progressWrap: {
      paddingHorizontal: s(16),
      paddingVertical: vs(6),
      backgroundColor: theme.card,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.divider,
    },
    webViewWrapper: {
      flex: 1,
      backgroundColor: theme.background,
    },
    webView: {
      flex: 1,
      backgroundColor: 'transparent',
    },
    toolbar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: s(16),
      paddingVertical: vs(10),
      backgroundColor: theme.card,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.divider,
      gap: s(10),
    },
    navGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(8),
    },
    navBtn: {
      width: ms(36),
      height: ms(36),
      borderRadius: ms(18),
      backgroundColor: theme.inputBg,
      borderWidth: 1,
      borderColor: theme.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    navBtnDisabled: {
      opacity: 0.4,
    },
    navBtnText: {
      fontSize: fs(15),
      fontWeight: '700',
      color: theme.text,
      includeFontPadding: false,
    },
    externalBtn: {
      height: ms(36),
      paddingHorizontal: s(14),
      borderRadius: ms(18),
      backgroundColor: theme.inputBg,
      borderWidth: 1,
      borderColor: theme.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    externalBtnText: {
      fontSize: fs(12),
      fontWeight: '600',
      color: theme.text,
      includeFontPadding: false,
    },
  });
