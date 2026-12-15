import { StyleSheet } from 'react-native';
import { AppTheme } from '@/theme/Colors';
import { fs, ms, s, vs } from '@/theme/Responsive';
import { ScreenLayout } from '@/theme/Tokens';

export const createSettingsStyles = (theme: AppTheme) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: theme.background,
    },
    scrollContent: {
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingTop: ScreenLayout.paddingTop,
      paddingBottom: ScreenLayout.paddingBottom,
      gap: ScreenLayout.gap,
      width: '100%',
    },
    scrollContentLandscape: {
      width: '100%',
    },
    landscapeGrid: {
      flexDirection: 'row',
      gap: ScreenLayout.rowGap,
      alignItems: 'flex-start',
    },
    landscapeColumn: {
      flex: 1,
      gap: ScreenLayout.gap,
    },
    section: {
      gap: vs(4),
    },
    sectionTitle: {
      fontSize: fs(12),
      fontWeight: '700',
      color: theme.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 0.7,
      paddingHorizontal: s(4),
      includeFontPadding: false,
    },
    card: {
      backgroundColor: theme.card,
      borderRadius: ms(16),
      borderWidth: 1,
      borderColor: theme.border,
      overflow: 'hidden',
    },
    blockPadding: {
      padding: ms(18),
      gap: vs(12),
    },
    rowItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: ms(18),
      paddingVertical: vs(16),
      gap: s(14),
    },
    rowDivider: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.divider,
    },
    rowLeft: {
      flex: 1,
      gap: vs(3),
    },
    rowRightText: {
      fontSize: fs(13),
      fontWeight: '600',
      color: theme.textSecondary,
      includeFontPadding: false,
      maxWidth: '55%',
      textAlign: 'right',
    },
    chevronText: {
      fontSize: fs(18),
      fontWeight: '600',
      color: theme.textMuted,
      includeFontPadding: false,
    },
    segmentRow: {
      flexDirection: 'row',
      backgroundColor: theme.inputBg,
      borderRadius: ms(12),
      padding: s(4),
      gap: s(6),
    },
    segmentBtn: {
      flex: 1,
      height: ms(42),
      borderRadius: ms(10),
      alignItems: 'center',
      justifyContent: 'center',
    },
    segmentBtnActive: {
      backgroundColor: theme.primary,
    },
    segmentText: {
      fontSize: fs(13),
      fontWeight: '600',
      color: theme.textSecondary,
      includeFontPadding: false,
    },
    segmentTextActive: {
      color: '#FFFFFF',
      fontWeight: '700',
    },
    sheetContent: {
      gap: vs(14),
    },
    candidateList: {
      gap: vs(8),
      maxHeight: vs(240),
    },
    candidateRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: ms(12),
      borderRadius: ms(12),
      backgroundColor: theme.inputBg,
      borderWidth: 1,
      borderColor: theme.border,
      gap: s(10),
    },
    candidateInfo: {
      flex: 1,
      minWidth: 0,
      gap: vs(2),
    },
  });
