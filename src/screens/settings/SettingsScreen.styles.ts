import { StyleSheet } from 'react-native';
import { AppTheme } from '@/theme/Colors';
import { fs, ms, s, vs } from '@/theme/Responsive';

export const createSettingsStyles = (theme: AppTheme) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: theme.background,
    },
    scrollContent: {
      paddingHorizontal: s(16),
      paddingTop: vs(12),
      paddingBottom: vs(36),
      gap: vs(16),
    },
    section: {
      gap: vs(8),
    },
    sectionTitle: {
      fontSize: fs(11),
      fontWeight: '700',
      color: theme.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 0.7,
      paddingHorizontal: s(4),
      includeFontPadding: false,
    },
    card: {
      backgroundColor: theme.card,
      borderRadius: ms(14),
      borderWidth: 1,
      borderColor: theme.border,
      overflow: 'hidden',
    },
    blockPadding: {
      padding: s(14),
      gap: vs(10),
    },
    rowItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: s(14),
      paddingVertical: vs(12),
      gap: s(12),
    },
    rowDivider: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.divider,
    },
    rowLeft: {
      flex: 1,
      gap: vs(2),
    },
    rowRightText: {
      fontSize: fs(12),
      fontWeight: '600',
      color: theme.textSecondary,
      includeFontPadding: false,
    },
    chevronText: {
      fontSize: fs(16),
      fontWeight: '600',
      color: theme.textMuted,
      includeFontPadding: false,
    },
    segmentRow: {
      flexDirection: 'row',
      backgroundColor: theme.inputBg,
      borderRadius: ms(10),
      padding: s(3),
      gap: s(4),
    },
    segmentBtn: {
      flex: 1,
      height: ms(34),
      borderRadius: ms(8),
      alignItems: 'center',
      justifyContent: 'center',
    },
    segmentBtnActive: {
      backgroundColor: theme.primary,
    },
    segmentText: {
      fontSize: fs(12),
      fontWeight: '600',
      color: theme.textSecondary,
      includeFontPadding: false,
    },
    segmentTextActive: {
      color: '#FFFFFF',
      fontWeight: '700',
    },
    actionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(8),
    },
    actionBtnFlex: {
      flex: 1,
    },
    outlinePill: {
      flex: 1,
      minHeight: ms(36),
      paddingHorizontal: s(8),
      borderRadius: ms(10),
      backgroundColor: theme.inputBg,
      borderWidth: 1,
      borderColor: theme.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    outlinePillText: {
      fontSize: fs(11),
      fontWeight: '700',
      color: theme.text,
      textAlign: 'center',
      includeFontPadding: false,
    },
    previewImage: {
      width: '100%',
      height: vs(140),
      borderRadius: ms(10),
      overflow: 'hidden',
    },
  });
