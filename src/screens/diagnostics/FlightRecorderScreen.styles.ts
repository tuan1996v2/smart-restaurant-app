import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { fs, ms, s, vs } from '@/theme/Responsive';
import { ScreenLayout } from '@/theme/Tokens';

export const createStyles = (theme: AppTheme) => {
  const isDark = theme.mode === 'dark';

  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    headerCopyBtn: {
      paddingHorizontal: s(12),
      paddingVertical: vs(6),
      borderRadius: ms(14),
      backgroundColor: theme.primary,
    },
    headerCopyText: {
      fontSize: fs(12),
      fontWeight: '700',
      color: '#FFFFFF',
    },
    listContent: {
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingTop: ScreenLayout.paddingTop,
      paddingBottom: vs(96),
    },
    listHeader: {
      gap: vs(8),
      marginBottom: vs(6),
    },
    tabRow: {
      flexDirection: 'row',
      backgroundColor: theme.inputBg,
      borderRadius: ms(14),
      padding: s(4),
      gap: s(4),
    },
    tabBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: vs(9),
      borderRadius: ms(11),
      gap: s(6),
    },
    tabBtnActive: {
      backgroundColor: theme.card,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: vs(2) },
      shadowOpacity: isDark ? 0.3 : 0.08,
      shadowRadius: ms(4),
      elevation: 2,
    },
    tabText: {
      fontSize: fs(13),
      fontWeight: '600',
      color: theme.textSecondary,
    },
    tabTextActive: {
      fontSize: fs(13),
      fontWeight: '700',
      color: theme.text,
    },
    crashedBadge: {
      paddingHorizontal: s(6),
      paddingVertical: vs(2),
      borderRadius: ms(8),
      backgroundColor: '#EF4444',
    },
    crashedBadgeText: {
      fontSize: fs(9),
      fontWeight: '800',
      color: '#FFFFFF',
    },
    summaryCard: {
      backgroundColor: theme.card,
      borderRadius: ms(18),
      padding: ms(14),
      borderWidth: 1,
      borderColor: theme.border,
      gap: vs(8),
    },
    summaryTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: s(8),
    },
    statusPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(6),
      paddingHorizontal: s(10),
      paddingVertical: vs(4),
      borderRadius: ms(12),
    },
    statusPillOk: {
      backgroundColor: '#10B9811A',
    },
    statusPillError: {
      backgroundColor: '#EF44441A',
    },
    statusDotOk: {
      width: s(7),
      height: s(7),
      borderRadius: s(3.5),
      backgroundColor: '#10B981',
    },
    statusDotError: {
      width: s(7),
      height: s(7),
      borderRadius: s(3.5),
      backgroundColor: '#EF4444',
    },
    statusTextOk: {
      fontSize: fs(11),
      fontWeight: '700',
      color: '#10B981',
    },
    statusTextError: {
      fontSize: fs(11),
      fontWeight: '700',
      color: '#EF4444',
    },
    summaryMetaText: {
      fontSize: fs(12),
      fontWeight: '600',
      color: theme.textSecondary,
    },
    sessionIdText: {
      fontSize: fs(10.5),
      color: theme.textMuted,
      fontFamily: 'Courier',
    },
    crashCard: {
      backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#FEF2F2',
      borderRadius: ms(18),
      padding: ms(14),
      borderWidth: 1,
      borderColor: isDark ? 'rgba(239, 68, 68, 0.35)' : '#FECACA',
      gap: vs(8),
    },
    crashHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: s(8),
    },
    crashTitle: {
      flex: 1,
      fontSize: fs(14),
      fontWeight: '800',
      color: '#DC2626',
    },
    crashTag: {
      paddingHorizontal: s(8),
      paddingVertical: vs(3),
      borderRadius: ms(8),
      backgroundColor: '#EF4444',
    },
    crashTagText: {
      fontSize: fs(9.5),
      fontWeight: '800',
      color: '#FFFFFF',
    },
    crashScreenRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(6),
    },
    crashScreenLabel: {
      fontSize: fs(12),
      fontWeight: '600',
      color: theme.textSecondary,
    },
    crashScreenValue: {
      fontSize: fs(12),
      fontWeight: '700',
      color: theme.text,
    },
    crashMessage: {
      fontSize: fs(13),
      fontWeight: '600',
      color: theme.text,
      lineHeight: fs(19),
    },
    toggleStackBtn: {
      alignSelf: 'flex-start',
      paddingVertical: vs(4),
    },
    toggleStackText: {
      fontSize: fs(12),
      fontWeight: '700',
      color: theme.primary,
    },
    crashStackBox: {
      backgroundColor: isDark ? 'rgba(0, 0, 0, 0.32)' : 'rgba(255, 255, 255, 0.75)',
      borderRadius: ms(10),
      padding: ms(10),
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
    },
    crashStack: {
      fontSize: fs(10.5),
      color: theme.textSecondary,
      fontFamily: 'Courier',
      lineHeight: fs(15),
    },
    actionRow: {
      flexDirection: 'row',
      gap: s(8),
    },
    primaryBtn: {
      flex: 1.4,
      backgroundColor: theme.primary,
      borderRadius: ms(14),
      paddingVertical: vs(11),
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryBtnText: {
      fontSize: fs(13),
      fontWeight: '700',
      color: '#FFFFFF',
    },
    secondaryBtn: {
      flex: 1,
      backgroundColor: theme.card,
      borderRadius: ms(14),
      paddingVertical: vs(11),
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: theme.border,
    },
    secondaryBtnText: {
      fontSize: fs(12.5),
      fontWeight: '600',
      color: theme.text,
    },
    filterScroll: {
      gap: s(8),
      paddingVertical: vs(2),
    },
    filterChip: {
      paddingHorizontal: s(12),
      paddingVertical: vs(6),
      borderRadius: ms(16),
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
    },
    filterChipActive: {
      backgroundColor: theme.primary,
      borderColor: theme.primary,
    },
    filterText: {
      fontSize: fs(12),
      fontWeight: '600',
      color: theme.textSecondary,
    },
    filterTextActive: {
      color: '#FFFFFF',
      fontWeight: '700',
    },
    timelineRow: {
      flexDirection: 'row',
      alignItems: 'stretch',
      gap: s(10),
    },
    timelineRail: {
      width: s(16),
      alignItems: 'center',
    },
    timelineDot: {
      width: s(10),
      height: s(10),
      borderRadius: s(5),
      marginTop: vs(14),
    },
    dotError: {
      backgroundColor: '#EF4444',
    },
    dotNav: {
      backgroundColor: '#6366F1',
    },
    dotApi: {
      backgroundColor: '#0EA5E9',
    },
    dotLifecycle: {
      backgroundColor: '#F59E0B',
    },
    dotAction: {
      backgroundColor: '#10B981',
    },
    dotSystem: {
      backgroundColor: '#8B5CF6',
    },
    timelineLine: {
      flex: 1,
      width: 1.5,
      backgroundColor: theme.border,
      marginTop: vs(4),
    },
    crumbCard: {
      flex: 1,
      backgroundColor: theme.card,
      borderRadius: ms(14),
      padding: ms(12),
      borderWidth: 1,
      borderColor: theme.border,
      marginBottom: vs(10),
      gap: vs(5),
    },
    crumbTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: s(8),
    },
    catPill: {
      paddingHorizontal: s(8),
      paddingVertical: vs(2),
      borderRadius: ms(8),
      backgroundColor: theme.inputBg,
    },
    catText: {
      fontSize: fs(10.5),
      fontWeight: '700',
      color: theme.text,
    },
    catError: {
      backgroundColor: '#EF444420',
    },
    catNav: {
      backgroundColor: '#6366F120',
    },
    catApi: {
      backgroundColor: '#0EA5E920',
    },
    catLifecycle: {
      backgroundColor: '#F59E0B20',
    },
    catAction: {
      backgroundColor: '#10B98120',
    },
    catSystem: {
      backgroundColor: '#8B5CF620',
    },
    crumbTime: {
      fontSize: fs(11),
      fontWeight: '600',
      color: theme.textMuted,
      fontFamily: 'Courier',
    },
    crumbMessage: {
      fontSize: fs(13),
      fontWeight: '600',
      color: theme.text,
      lineHeight: fs(18),
    },
    crumbMetaRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: s(6),
      marginTop: vs(2),
    },
    crumbMetaChip: {
      paddingHorizontal: s(7),
      paddingVertical: vs(2),
      borderRadius: ms(6),
      backgroundColor: theme.inputBg,
    },
    crumbMetaText: {
      fontSize: fs(10.5),
      color: theme.textSecondary,
    },
    emptyBox: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: vs(40),
      paddingHorizontal: s(20),
    },
    emptyText: {
      fontSize: fs(13.5),
      color: theme.textMuted,
      textAlign: 'center',
    },
  });
};
