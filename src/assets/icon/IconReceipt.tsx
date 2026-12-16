import * as React from 'react';
import { Path } from 'react-native-svg';
import SvgStrokeIcon, { type VectorIconProps } from './SvgStrokeIcon';

const IconReceipt = (props: VectorIconProps) => (
  <SvgStrokeIcon {...props}>
    {iconColor => (
      <>
        <Path
          d="M5 3V21L8 19L12 21L16 19L19 21V3L16 5L12 3L8 5L5 3Z"
          fill="none"
          stroke={iconColor}
          strokeWidth={props.strokeWidth ?? 2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M9 9H15"
          fill="none"
          stroke={iconColor}
          strokeWidth={props.strokeWidth ?? 2}
          strokeLinecap="round"
        />
        <Path
          d="M9 13H15"
          fill="none"
          stroke={iconColor}
          strokeWidth={props.strokeWidth ?? 2}
          strokeLinecap="round"
        />
      </>
    )}
  </SvgStrokeIcon>
);

export default React.memo(IconReceipt);
