import { s } from '@/theme/Responsive';
import * as React from 'react';
import Svg, { Path, Rect, SvgProps } from 'react-native-svg';

const IconLock = (props: SvgProps) => (
  <Svg
    width={props.width || s(22)}
    height={props.height || s(22)}
    viewBox="0 0 24 24"
    fill="none"
    {...props}>
    <Rect
      x="5"
      y="11"
      width="14"
      height="10"
      rx="2"
      stroke={props.fill || '#000'}
      strokeWidth="2"
    />
    <Path
      d="M8 11V7A4 4 0 0 1 16 7V11"
      stroke={props.fill || '#000'}
      strokeWidth="2"
      strokeLinecap="round"
    />
  </Svg>
);

export default React.memo(IconLock);
