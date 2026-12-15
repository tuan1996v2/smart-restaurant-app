import { StyleSheet } from 'react-native';
import { type AppTheme } from '@/theme/Colors';
import { fs, ms, s, vs } from '@/theme/Responsive';

export const createBottomSheetStyles = (theme: AppTheme) =>
  StyleSheet.create({
    modalRoot: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    keyboardAvoid: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    backdrop: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      backgroundColor: '#000000',
    },
    backdropPressable: {
      flex: 1,
    },
    sheetContainer: {
      width: '100%',
      backgroundColor: theme.card,
      borderTopLeftRadius: ms(24),
      borderTopRightRadius: ms(24),
      borderTopWidth: 1,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      borderColor: theme.border,
      overflow: 'hidden',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: -6 },
      shadowOpacity: 0.16,
      shadowRadius: 14,
      elevation: 16,
    },
    dragHeader: {
      paddingTop: vs(8),
      paddingHorizontal: s(12),
      paddingBottom: vs(8),
    },
    grabber: {
      alignSelf: 'center',
      width: s(42),
      height: vs(4),
      borderRadius: ms(2),
      backgroundColor: theme.divider,
      marginBottom: vs(6),
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: s(10),
    },
    headerTitleGroup: {
      flex: 1,
    },
    title: {
      fontSize: fs(17),
      fontWeight: '700',
      color: theme.text,
    },
    subtitle: {
      fontSize: fs(12),
      color: theme.textSecondary,
      marginTop: vs(2),
    },
    closeBtn: {
      width: ms(30),
      height: ms(30),
      borderRadius: ms(15),
      backgroundColor: theme.background,
      alignItems: 'center',
      justifyContent: 'center',
    },
    closeBtnText: {
      fontSize: fs(13),
      fontWeight: '700',
      color: theme.textSecondary,
    },
    headerDivider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: theme.divider,
    },
    content: {
      flex: 1,
      paddingHorizontal: s(12),
      paddingTop: vs(8),
    },
    scrollContentContainer: {
      paddingBottom: vs(14),
    },
  });
