import React from 'react';
import { Text, type TextProps } from 'react-native';
import { useStyles } from '@/theme/useStyles';
import { createAppTextStyles } from './AppText.styles';

export type AppTextVariant =
  | 'display'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'subtitle'
  | 'body'
  | 'bodySm'
  | 'caption'
  | 'label';

export type AppTextColor =
  | 'primary'
  | 'secondary'
  | 'muted'
  | 'accent'
  | 'success'
  | 'error'
  | 'warning'
  | 'info'
  | 'inverted';

export type AppTextWeight = 'regular' | 'medium' | 'semibold' | 'bold';
export type AppTextAlign = 'left' | 'center' | 'right';

export interface AppTextProps extends TextProps {
  variant?: AppTextVariant;
  color?: AppTextColor;
  weight?: AppTextWeight;
  align?: AppTextAlign;
}

const COLOR_STYLE_MAP = {
  primary: 'colorPrimary',
  secondary: 'colorSecondary',
  muted: 'colorMuted',
  accent: 'colorAccent',
  success: 'colorSuccess',
  error: 'colorError',
  warning: 'colorWarning',
  info: 'colorInfo',
  inverted: 'colorInverted',
} as const;

const WEIGHT_STYLE_MAP = {
  regular: 'weightRegular',
  medium: 'weightMedium',
  semibold: 'weightSemibold',
  bold: 'weightBold',
} as const;

const ALIGN_STYLE_MAP = {
  left: 'alignLeft',
  center: 'alignCenter',
  right: 'alignRight',
} as const;

/**
 * Typography chuẩn của Design System: tự động ăn Light/Dark theme,
 * giới hạn maxFontSizeMultiplier={1.3} để vừa hỗ trợ Accessibility vừa không vỡ layout.
 */
const AppText: React.FC<AppTextProps> = ({
  variant = 'body',
  color = 'primary',
  weight,
  align,
  style,
  maxFontSizeMultiplier = 1.3,
  children,
  ...rest
}) => {
  const styles = useStyles(createAppTextStyles);

  return (
    <Text
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[
        styles[variant],
        styles[COLOR_STYLE_MAP[color]],
        weight ? styles[WEIGHT_STYLE_MAP[weight]] : undefined,
        align ? styles[ALIGN_STYLE_MAP[align]] : undefined,
        style,
      ]}
      {...rest}>
      {children}
    </Text>
  );
};

export default React.memo(AppText);
