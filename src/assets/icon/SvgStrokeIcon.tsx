import * as React from 'react';
import Svg, { type SvgProps } from 'react-native-svg';
import { ms } from '@/theme/Responsive';

export interface VectorIconProps extends SvgProps {
  size?: number;
  color?: string;
}

interface SvgStrokeIconProps extends Omit<VectorIconProps, 'children'> {
  defaultSize?: number;
  defaultColor?: string;
  children: (color: string) => React.ReactNode;
}

const SvgStrokeIcon: React.FC<SvgStrokeIconProps> = ({
  size,
  width,
  height,
  color,
  stroke,
  fill,
  defaultSize = ms(20),
  defaultColor = '#0F172A',
  children,
  ...rest
}) => {
  const iconWidth = size ?? width ?? defaultSize;
  const iconHeight = size ?? height ?? iconWidth;
  const iconColor =
    color ??
    (typeof stroke === 'string' ? stroke : undefined) ??
    (typeof fill === 'string' ? fill : undefined) ??
    defaultColor;

  return (
    <Svg {...rest} width={iconWidth} height={iconHeight} viewBox="0 0 24 24" fill="none">
      {children(iconColor)}
    </Svg>
  );
};

export default React.memo(SvgStrokeIcon);
