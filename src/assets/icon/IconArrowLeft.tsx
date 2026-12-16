import * as React from 'react';
import { Path } from 'react-native-svg';
import SvgStrokeIcon, { type VectorIconProps } from './SvgStrokeIcon';

const IconArrowLeft = (props: VectorIconProps) => (
  <SvgStrokeIcon {...props}>
    {iconColor => (
      <Path
        d="M15 18L9 12L15 6"
        fill="none"
        stroke={iconColor}
        strokeWidth={props.strokeWidth ?? 2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    )}
  </SvgStrokeIcon>
);

export default React.memo(IconArrowLeft);
