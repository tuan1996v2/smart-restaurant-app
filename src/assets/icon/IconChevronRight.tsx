import * as React from 'react';
import { Path } from 'react-native-svg';
import SvgStrokeIcon, { type VectorIconProps } from './SvgStrokeIcon';

const IconChevronRight = (props: VectorIconProps) => (
  <SvgStrokeIcon {...props}>
    {iconColor => (
      <Path
        d="M9 18L15 12L9 6"
        fill="none"
        stroke={iconColor}
        strokeWidth={props.strokeWidth ?? 2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    )}
  </SvgStrokeIcon>
);

export default React.memo(IconChevronRight);
