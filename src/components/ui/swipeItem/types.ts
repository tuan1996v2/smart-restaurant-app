import type { ReactElement, ReactNode } from 'react';
import { ESwipeType } from './constants';
import type { StyleProp, ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

export type TItemKey = string | number;

export type TSwipeableItemWrapper = {
  id: TItemKey;
  children: ReactElement;
  animationType?: ESwipeType;
  leftSwipeView?: ReactElement;
  rightSwipeView?: ReactElement;
  leftFullSwipeView?: ReactElement;
  rightFullSwipeView?: ReactElement;
  onLeftFullSwipe?: (key: TItemKey) => void;
  onRightFullSwipe?: (key: TItemKey) => void;
  leftSwipeViewContainerStyle?: StyleProp<ViewStyle>;
  rightSwipeViewContainerStyle?: StyleProp<ViewStyle>;
  leftFullSwipeViewContainerStyle?: StyleProp<ViewStyle>;
  rightFullSwipeViewContainerStyle?: StyleProp<ViewStyle>;
  itemContainerStyle?: StyleProp<ViewStyle>;
};

export type TListItem = {
  id: TItemKey;
  children: ReactNode;
  animationType: ESwipeType | undefined;
  onLeftFullSwipe: ((key: TItemKey) => void) | undefined;
  onRightFullSwipe: ((key: TItemKey) => void) | undefined;
  leftSwipeViewWidth: SharedValue<number>;
  rightSwipeViewWidth: SharedValue<number>;
  itemWidth: SharedValue<number>;
  itemContainerStyle?: StyleProp<ViewStyle>;
};
