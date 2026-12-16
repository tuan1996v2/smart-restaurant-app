import * as React from 'react';
import { Path } from 'react-native-svg';
import SvgStrokeIcon, { type VectorIconProps } from './SvgStrokeIcon';

const IconPlus = (props: VectorIconProps) => (
  <SvgStrokeIcon {...props}>
    {iconColor => (
      <>
        <Path
          d="M12 5V19"
          fill="none"
          stroke={iconColor}
          strokeWidth={props.strokeWidth ?? 2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M5 12H19"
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

export default React.memo(IconPlus);
