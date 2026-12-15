import { s } from '@/theme/Responsive';
import * as React from 'react';
import Svg, { Path, Rect, SvgProps } from 'react-native-svg';

const IconTablet = (props: SvgProps) => (
  <Svg
    width={props.width || s(22)}
    height={props.height || s(22)}
    viewBox="0 0 24 24"
    fill="none"
    {...props}>
    <Rect
      x="4"
      y="3"
      width="16"
      height="18"
      rx="2.5"
      stroke={props.fill || '#000'}
      strokeWidth="2"
    />
    <Path d="M11 17.5H13" stroke={props.fill || '#000'} strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

export default React.memo(IconTablet);
