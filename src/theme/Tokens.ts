import { Platform, type TextStyle, type ViewStyle } from 'react-native';
import { fs, ms, s, vs } from './Responsive';

/**
 * Design System Spacing Scale (4pt grid, responsive theo độ rộng thiết bị).
 */
export const Spacing = {
  xxs: s(2),
  xs: s(4),
  sm: s(8),
  md: s(12),
  lg: s(16),
  xl: s(20),
  xxl: s(24),
  xxxl: s(32),
} as const;

/**
 * Shared screen-level padding/gap tokens so every screen shares uniform minimal gutters.
 */
export const ScreenLayout = {
  paddingHorizontal: s(8),
  paddingTop: vs(6),
  paddingBottom: vs(16),
  gap: vs(8),
  rowGap: s(8),
  cardPadding: ms(12),
  gridItemPadding: ms(3),
} as const;

/**
 * Design System Border Radius Scale.
 */
export const Radius = {
  xs: ms(4),
  sm: ms(8),
  md: ms(12),
  lg: ms(16),
  xl: ms(20),
  xxl: ms(24),
  full: 9999,
} as const;

/**
 * Design System Typography Scale.
 * Sử dụng kèm <AppText variant="..." /> để đảm bảo đồng bộ toàn bộ Super App.
 */
export const Typography: Record<
  'display' | 'h1' | 'h2' | 'h3' | 'subtitle' | 'body' | 'bodySm' | 'caption' | 'label',
  TextStyle
> = {
  display: {
    fontSize: fs(28),
    lineHeight: fs(34),
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  h1: {
    fontSize: fs(24),
    lineHeight: fs(30),
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  h2: {
    fontSize: fs(20),
    lineHeight: fs(26),
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  h3: {
    fontSize: fs(17),
    lineHeight: fs(23),
    fontWeight: '600',
  },
  subtitle: {
    fontSize: fs(15),
    lineHeight: fs(21),
    fontWeight: '600',
  },
  body: {
    fontSize: fs(14),
    lineHeight: fs(20),
    fontWeight: '400',
  },
  bodySm: {
    fontSize: fs(13),
    lineHeight: fs(18),
    fontWeight: '400',
  },
  caption: {
    fontSize: fs(12),
    lineHeight: fs(16),
    fontWeight: '500',
  },
  label: {
    fontSize: fs(11),
    lineHeight: fs(14),
    fontWeight: '700',
    letterSpacing: 0.4,
  },
};

/**
 * Cross-platform Elevation & Shadow tokens.
 */
export const Shadows: Record<'sm' | 'md' | 'lg', ViewStyle> = {
  sm: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 4,
    },
    default: {
      elevation: 2,
    },
  }),
  md: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
    },
    default: {
      elevation: 5,
    },
  }),
  lg: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.16,
      shadowRadius: 20,
    },
    default: {
      elevation: 10,
    },
  }),
};
