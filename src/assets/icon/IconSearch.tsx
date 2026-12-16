import * as React from 'react';
import { Circle, Path } from 'react-native-svg';
import SvgStrokeIcon, { type VectorIconProps } from './SvgStrokeIcon';
import { ms } from '@/theme/Responsive';

const IconSearch = (props: VectorIconProps) => (
  <SvgStrokeIcon defaultSize={ms(18)} defaultColor="#64748B" {...props}>
    {iconColor => (
      <>
        <Circle
          cx="11"
          cy="11"
          r="7"
          fill="none"
          stroke={iconColor}
          strokeWidth={props.strokeWidth ?? 2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M20 20L16.1 16.1"
          fill="none"
          stroke={iconColor}
          strokeWidth={props.strokeWidth ?? 2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    )}
  </SvgStrokeIcon>
);

export default React.memo(IconSearch);
