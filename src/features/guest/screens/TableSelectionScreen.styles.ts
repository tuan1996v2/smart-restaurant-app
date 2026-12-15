import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, s, vs } from '@/theme/Responsive';
import { Radius, ScreenLayout, Shadows } from '@/theme/Tokens';

export const createTableSelectionStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    landscapeShell: {
      flex: 1,
      flexDirection: 'row',
      width: '100%',
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingTop: ScreenLayout.paddingTop,
      gap: ScreenLayout.rowGap,
    },
    landscapeSidebar: {
      width: 232,
      flexGrow: 0,
      flexShrink: 0,
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      borderWidth: 1,
      borderColor: theme.border,
      marginBottom: vs(6),
      overflow: 'hidden',
      ...Shadows.sm,
    },
    sidebarScrollContent: {
      padding: ms(10),
      gap: vs(10),
    },
    sidebarSection: {
      gap: vs(5),
    },
    sidebarSectionTitle: {
      paddingHorizontal: s(2),
      marginBottom: vs(1),
    },
    sidebarButton: {
      paddingVertical: vs(9),
      paddingHorizontal: s(10),
      borderRadius: Radius.md,
      backgroundColor: theme.inputBg,
    },
    sidebarButtonActive: {
      backgroundColor: theme.primary,
    },
    landscapeMain: {
      flex: 1,
      minWidth: 0,
    },
    filterSection: {
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingTop: ScreenLayout.paddingTop,
      paddingBottom: vs(4),
      gap: vs(6),
      backgroundColor: theme.background,
      width: '100%',
    },
    searchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(6),
    },
    searchInputWrap: {
      flex: 1,
      minWidth: 0,
    },
    horizontalChipRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(6),
      paddingVertical: vs(1),
    },
    chipRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: s(6),
    },
    listContent: {
      paddingHorizontal: ScreenLayout.paddingHorizontal - ScreenLayout.gridItemPadding,
      paddingTop: vs(2),
      paddingBottom: ScreenLayout.paddingBottom,
      width: '100%',
    },
    landscapeListContent: {
      paddingBottom: ScreenLayout.paddingBottom,
    },
    cardWrapper: {
      flex: 1,
      padding: ScreenLayout.gridItemPadding,
    },
    tableCard: {
      flex: 1,
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ms(10),
      borderWidth: 1.5,
      borderColor: theme.border,
      gap: vs(6),
      minHeight: vs(104),
      justifyContent: 'space-between',
      ...Shadows.sm,
    },
    tableCardAvailable: {
      backgroundColor: `${theme.success}0D`,
      borderColor: `${theme.success}65`,
    },
    tableCardOccupied: {
      backgroundColor: `${theme.warning}0A`,
      borderColor: `${theme.warning}60`,
    },
    tableCardLocked: {
      backgroundColor: `${theme.error}08`,
      borderColor: `${theme.error}50`,
      opacity: 0.82,
    },
    tableCardSelected: {
      borderColor: theme.primary,
      borderWidth: 2,
      backgroundColor: theme.actionBg,
    },
    badgeRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: s(4),
    },
    cardHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(4),
    },
    codePill: {
      backgroundColor: theme.actionBg,
      paddingHorizontal: s(6),
      paddingVertical: vs(2),
      borderRadius: Radius.sm,
      flexShrink: 1,
    },
    codeText: {
      flexShrink: 1,
    },
    cardBody: {
      gap: vs(4),
    },
    cardMeta: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(6),
      paddingTop: vs(6),
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.divider,
    },
    areaText: {
      flex: 1,
    },
    capacityPill: {
      backgroundColor: theme.card,
      paddingHorizontal: s(8),
      paddingVertical: vs(2),
      borderRadius: Radius.full,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
      flexShrink: 0,
    },
    footerLoader: {
      paddingVertical: vs(20),
      alignItems: 'center',
    },
    headerActionsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(8),
    },
    sheetContent: {
      gap: vs(8),
    },
    sheetDualRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: s(8),
    },
    sheetCodeCol: {
      flex: 1.25,
      marginBottom: 0,
    },
    sheetCapacityCol: {
      flex: 0.75,
      marginBottom: 0,
    },
    sheetEqualCol: {
      flex: 1,
      marginBottom: 0,
    },
    sheetInputCompact: {
      marginBottom: 0,
    },
    sheetSectionLabel: {
      marginBottom: vs(4),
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
      borderRadius: Radius.lg,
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
