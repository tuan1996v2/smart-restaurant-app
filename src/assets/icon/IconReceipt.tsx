import { s } from '@/theme/Responsive';
import * as React from 'react';
import Svg, { Path, SvgProps } from 'react-native-svg';

const IconReceipt = (props: SvgProps) => (
  <Svg
    width={props.width || s(22)}
    height={props.height || s(22)}
    viewBox="0 0 24 24"
    fill="none"
    {...props}>
    <Path
      d="M5 3V21L8 19L12 21L16 19L19 21V3L16 5L12 3L8 5L5 3Z"
      stroke={props.fill || '#000'}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path d="M9 9H15" stroke={props.fill || '#000'} strokeWidth="2" strokeLinecap="round" />
    <Path d="M9 13H15" stroke={props.fill || '#000'} strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

export default React.memo(IconReceipt);
