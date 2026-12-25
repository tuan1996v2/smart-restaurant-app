import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { ms, s, vs } from '@/theme/Responsive';
import { Radius, ScreenLayout, Shadows } from '@/theme/Tokens';

export const createKitchenStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    controlsBar: {
      paddingHorizontal: ScreenLayout.paddingHorizontal,
      paddingTop: ScreenLayout.paddingTop,
      paddingBottom: vs(4),
      gap: vs(6),
      backgroundColor: theme.background,
    },
    modeTabsRow: {
      flexDirection: 'row',
      gap: s(6),
    },
    modeTabBtn: {
      flex: 1,
      minHeight: vs(40),
      borderRadius: Radius.md,
      backgroundColor: theme.inputBg,
      borderWidth: 1,
      borderColor: theme.border,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: s(8),
    },
    modeTabBtnActive: {
      backgroundColor: theme.primary,
      borderColor: theme.primary,
    },
    filterChipsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(6),
      paddingVertical: vs(1),
    },
    listContent: {
      paddingHorizontal: ScreenLayout.paddingHorizontal - ScreenLayout.gridItemPadding,
      paddingTop: vs(2),
      paddingBottom: ScreenLayout.paddingBottom,
      width: '100%',
    },
    cardWrapper: {
      flex: 1,
      padding: ScreenLayout.gridItemPadding,
    },
    orderCard: {
      flex: 1,
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: ScreenLayout.cardPadding,
      borderWidth: 1,
      borderColor: theme.border,
      gap: ScreenLayout.gap,
      justifyContent: 'space-between',
      ...Shadows.sm,
    },
    urgentCard: {
      borderColor: `${theme.error}70`,
      borderWidth: 1.5,
    },
    cardDone: {
      opacity: 0.72,
    },
    batchHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(10),
    },
    qtyHeroBadge: {
      minWidth: s(48),
      paddingHorizontal: s(10),
      paddingVertical: vs(8),
      borderRadius: Radius.md,
      backgroundColor: theme.primary,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    orderHeader: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(8),
    },
    orderHeaderBadges: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(6),
      flexShrink: 0,
    },
    orderTitleWrap: {
      flex: 1,
      minWidth: 0,
      gap: vs(2),
    },
    queueMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: s(8),
    },
    itemsContainer: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.divider,
      paddingTop: vs(8),
      gap: vs(6),
    },
    batchSubRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: theme.inputBg,
      borderRadius: Radius.md,
      paddingHorizontal: ms(10),
      paddingVertical: vs(8),
      gap: s(8),
    },
    itemRow: {
      backgroundColor: theme.inputBg,
      borderRadius: Radius.md,
      padding: ms(10),
      gap: vs(8),
    },
    itemRowDone: {
      opacity: 0.65,
    },
    itemTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: s(8),
    },
    itemInfo: {
      flex: 1,
      minWidth: 0,
      gap: vs(2),
    },
    footerLoader: {
      paddingVertical: vs(16),
      alignItems: 'center',
    },
  });
