import React, { memo } from 'react';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { usePanXGesture } from '../hooks/usePanXGesture';
import type { TListItem } from '../types';
import { ESwipeType } from '../constants';
import { View } from 'react-native';
import styles from './SwipeRevealWrapper/SwipeRevealWrapper.styles';

export const GestureDetectorComponent = memo(
  ({
    id,
    children,
    animationType,
    onLeftFullSwipe,
    onRightFullSwipe,
    leftSwipeViewWidth,
    rightSwipeViewWidth,
    itemWidth,
    itemContainerStyle,
  }: TListItem) => {
    const isLeftSwipe =
      animationType === ESwipeType.LEFT || animationType === ESwipeType.LEFT_RIGHT;
    const isRightSwipe =
      animationType === ESwipeType.RIGHT || animationType === ESwipeType.LEFT_RIGHT;
    const isLeftFullSwipe = animationType === ESwipeType.LEFT_FULL;
    const isRightFullSwipe = animationType === ESwipeType.RIGHT_FULL;

    const { panXAnimatedStyles, panXGesture } = usePanXGesture(
      leftSwipeViewWidth,
      rightSwipeViewWidth,
      id,
      onLeftFullSwipe,
      onRightFullSwipe,
      isLeftSwipe,
      isRightSwipe,
      isLeftFullSwipe,
      isRightFullSwipe,
      itemWidth,
    );

    return isLeftSwipe || isRightSwipe || isLeftFullSwipe || isRightFullSwipe ? (
      <GestureDetector gesture={panXGesture}>
        <Animated.View style={[panXAnimatedStyles, styles.zindex, itemContainerStyle]}>
          {children}
        </Animated.View>
      </GestureDetector>
    ) : (
      <View style={itemContainerStyle}>{children}</View>
    );
  },
);
