import React, { memo } from 'react';
import {
  IconAlert,
  IconArrowLeft,
  IconChevronRight,
  IconClose,
  IconLock,
  IconPlus,
  IconReceipt,
  IconSearch,
  IconSettings,
  IconTablet,
  IconTheme,
  IconTransfer,
} from '@/assets/icon';
import { ms } from '@/theme/Responsive';

export type AppIconName =
  | 'back'
  | 'chevron-left'
  | 'chevron-right'
  | 'search'
  | 'close'
  | 'plus'
  | 'lock'
  | 'settings'
  | 'tablet'
  | 'transfer'
  | 'receipt'
  | 'alert'
  | 'theme';

export interface AppIconProps {
  name: AppIconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

const AppIcon: React.FC<AppIconProps> = ({
  name,
  size = ms(20),
  color = '#0F172A',
  strokeWidth,
}) => {
  switch (name) {
    case 'back':
    case 'chevron-left':
      return <IconArrowLeft size={size} color={color} strokeWidth={strokeWidth} />;
    case 'chevron-right':
      return <IconChevronRight size={size} color={color} strokeWidth={strokeWidth} />;
    case 'search':
      return <IconSearch size={size} color={color} strokeWidth={strokeWidth} />;
    case 'close':
      return <IconClose size={size} color={color} strokeWidth={strokeWidth} />;
    case 'plus':
      return <IconPlus size={size} color={color} strokeWidth={strokeWidth} />;
    case 'lock':
      return <IconLock size={size} color={color} strokeWidth={strokeWidth} />;
    case 'settings':
      return <IconSettings size={size} color={color} strokeWidth={strokeWidth} />;
    case 'tablet':
      return <IconTablet size={size} color={color} strokeWidth={strokeWidth} />;
    case 'transfer':
      return <IconTransfer size={size} color={color} strokeWidth={strokeWidth} />;
    case 'receipt':
      return <IconReceipt size={size} color={color} strokeWidth={strokeWidth} />;
    case 'alert':
      return <IconAlert size={size} color={color} strokeWidth={strokeWidth} />;
    case 'theme':
      return <IconTheme width={size} height={size} fill={color} />;
  }
};

export default memo(AppIcon);
