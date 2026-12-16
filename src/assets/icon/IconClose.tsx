import * as React from 'react';
import { Path } from 'react-native-svg';
import SvgStrokeIcon, { type VectorIconProps } from './SvgStrokeIcon';
import { ms } from '@/theme/Responsive';

const IconClose = (props: VectorIconProps) => (
  <SvgStrokeIcon defaultSize={ms(16)} defaultColor="#64748B" {...props}>
    {iconColor => (
      <>
        <Path
          d="M18 6L6 18"
          fill="none"
          stroke={iconColor}
          strokeWidth={props.strokeWidth ?? 2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M6 6L18 18"
          fill="none"
          stroke={iconColor}
          strokeWidth={props.strokeWidth ?? 2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    )}
  </SvgStrokeIcon>
);

export default React.memo(IconClose);
