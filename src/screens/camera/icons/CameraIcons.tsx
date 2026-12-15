import React from 'react';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
}

export function FlashIcon({
  size = 20,
  color = '#FFFFFF',
  mode,
}: IconProps & { mode: 'off' | 'on' | 'auto' | 'screen' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M13 2L4.5 13.5H11.5L10.5 22L19.5 10.5H12.5L13 2Z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={mode === 'on' || mode === 'screen' ? color : 'none'}
      />
      {mode === 'off' && (
        <Line
          x1="3"
          y1="3"
          x2="21"
          y2="21"
          stroke={color}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
      )}
    </Svg>
  );
}

export function TorchIcon({
  size = 20,
  color = '#FFFFFF',
  active,
}: IconProps & { active?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 2H15M8 6H16L14 11V20C14 21.1 13.1 22 12 22C10.9 22 10 21.1 10 20V11L8 6Z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={active ? color : 'none'}
      />
    </Svg>
  );
}

export function GridIcon({ size = 20, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="3" y="3" width="18" height="18" rx="2.5" stroke={color} strokeWidth={1.8} />
      <Line x1="9" y1="3" x2="9" y2="21" stroke={color} strokeWidth={1.5} />
      <Line x1="15" y1="3" x2="15" y2="21" stroke={color} strokeWidth={1.5} />
      <Line x1="3" y1="9" x2="21" y2="9" stroke={color} strokeWidth={1.5} />
      <Line x1="3" y1="15" x2="21" y2="15" stroke={color} strokeWidth={1.5} />
    </Svg>
  );
}

export function TimerIcon({ size = 20, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="13" r="8" stroke={color} strokeWidth={1.8} />
      <Path d="M12 9V13L14.5 14.5" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      <Line
        x1="9.5"
        y1="2.5"
        x2="14.5"
        y2="2.5"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function SlidersIcon({ size = 20, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Line x1="4" y1="7" x2="20" y2="7" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      <Circle cx="9" cy="7" r="2.2" fill={color} />
      <Line x1="4" y1="17" x2="20" y2="17" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      <Circle cx="15" cy="17" r="2.2" fill={color} />
    </Svg>
  );
}

export function MicIcon({ size = 18, color = '#FFFFFF', muted }: IconProps & { muted?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="9" y="2" width="6" height="11" rx="3" stroke={color} strokeWidth={1.8} />
      <Path
        d="M5 10V12C5 15.866 8.134 19 12 19C15.866 19 19 15.866 19 12V10"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Line
        x1="12"
        y1="19"
        x2="12"
        y2="22"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      {muted && (
        <Line
          x1="3"
          y1="3"
          x2="21"
          y2="21"
          stroke="#FF453A"
          strokeWidth={2}
          strokeLinecap="round"
        />
      )}
    </Svg>
  );
}

export function BackArrowIcon({ size = 20, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M15 18L9 12L15 6"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
