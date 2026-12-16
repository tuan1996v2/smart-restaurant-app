import * as React from 'react';
import { Path, Rect } from 'react-native-svg';
import SvgStrokeIcon, { type VectorIconProps } from './SvgStrokeIcon';

const IconTablet = (props: VectorIconProps) => (
  <SvgStrokeIcon {...props}>
    {iconColor => (
      <>
        <Rect
          x="4"
          y="3"
          width="16"
          height="18"
          rx="2.5"
          fill="none"
          stroke={iconColor}
          strokeWidth={props.strokeWidth ?? 2}
        />
        <Path
          d="M11 17.5H13"
          fill="none"
          stroke={iconColor}
          strokeWidth={props.strokeWidth ?? 2}
          strokeLinecap="round"
        />
      </>
    )}
  </SvgStrokeIcon>
);

export default React.memo(IconTablet);
