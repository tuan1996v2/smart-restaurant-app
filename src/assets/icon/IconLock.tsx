import * as React from 'react';
import { Path, Rect } from 'react-native-svg';
import SvgStrokeIcon, { type VectorIconProps } from './SvgStrokeIcon';

const IconLock = (props: VectorIconProps) => (
  <SvgStrokeIcon {...props}>
    {iconColor => (
      <>
        <Rect
          x="5"
          y="11"
          width="14"
          height="10"
          rx="2"
          fill="none"
          stroke={iconColor}
          strokeWidth={props.strokeWidth ?? 2}
        />
        <Path
          d="M8 11V7A4 4 0 0 1 16 7V11"
          fill="none"
          stroke={iconColor}
          strokeWidth={props.strokeWidth ?? 2}
          strokeLinecap="round"
        />
      </>
    )}
  </SvgStrokeIcon>
);

export default React.memo(IconLock);
