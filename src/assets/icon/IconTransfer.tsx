import * as React from 'react';
import { Path } from 'react-native-svg';
import SvgStrokeIcon, { type VectorIconProps } from './SvgStrokeIcon';

const IconTransfer = (props: VectorIconProps) => (
  <SvgStrokeIcon {...props}>
    {iconColor => (
      <>
        <Path
          d="M7 16L3 12L7 8"
          fill="none"
          stroke={iconColor}
          strokeWidth={props.strokeWidth ?? 2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M3 12H16"
          fill="none"
          stroke={iconColor}
          strokeWidth={props.strokeWidth ?? 2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M17 8L21 12L17 16"
          fill="none"
          stroke={iconColor}
          strokeWidth={props.strokeWidth ?? 2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M21 12H12"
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

export default React.memo(IconTransfer);
