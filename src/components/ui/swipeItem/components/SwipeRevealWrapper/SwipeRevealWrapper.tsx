import React, { memo, useCallback } from 'react';
import type { TSwipeableItemWrapper } from '../../types';
import { useSharedValue } from 'react-native-reanimated';
import { ESwipeType } from '../../constants';
import { View, type LayoutChangeEvent } from 'react-native';
import styles from './SwipeRevealWrapper.styles';
import { GestureDetectorComponent } from '../GestureDetectorComponent';

export const SwipeableItemWrapperComponent = memo(
  ({
    id,
    children,
    animationType,
    leftSwipeView,
    rightSwipeView,
    leftFullSwipeView,
    rightFullSwipeView,
    onLeftFullSwipe,
    onRightFullSwipe,
    leftSwipeViewContainerStyle,
    rightSwipeViewContainerStyle,
    leftFullSwipeViewContainerStyle,
    rightFullSwipeViewContainerStyle,
    itemContainerStyle,
  }: TSwipeableItemWrapper) => {
    const leftSwipeViewWidth = useSharedValue(0);
    const rightSwipeViewWidth = useSharedValue(0);
    const itemWidth = useSharedValue(0);

    const onLayoutLeftSwipeView = useCallback(
      (event: LayoutChangeEvent) => {
        leftSwipeViewWidth.value = event.nativeEvent.layout.width;
      },
      [leftSwipeViewWidth],
    );

    const onLayoutRightSwipeView = useCallback(
      (event: LayoutChangeEvent) => {
        rightSwipeViewWidth.value = event.nativeEvent.layout.width;
      },
      [rightSwipeViewWidth],
    );

    const onLayoutItem = useCallback(
      (event: LayoutChangeEvent) => {
        itemWidth.value = event.nativeEvent.layout.width;
      },
      [itemWidth],
    );

    return (
      <View onLayout={onLayoutItem}>
        <GestureDetectorComponent
          onLeftFullSwipe={onLeftFullSwipe}
          onRightFullSwipe={onRightFullSwipe}
          id={id}
          animationType={animationType}
          leftSwipeViewWidth={leftSwipeViewWidth}
          rightSwipeViewWidth={rightSwipeViewWidth}
          itemWidth={itemWidth}
          itemContainerStyle={itemContainerStyle}>
          {children}
        </GestureDetectorComponent>
        {(animationType === ESwipeType.LEFT || animationType === ESwipeType.LEFT_RIGHT) &&
        leftSwipeView ? (
          <View
            onLayout={onLayoutLeftSwipeView}
            style={[styles.rightContainer, leftSwipeViewContainerStyle]}>
            {leftSwipeView}
          </View>
        ) : null}
        {(animationType === ESwipeType.RIGHT || animationType === ESwipeType.LEFT_RIGHT) &&
        rightSwipeView ? (
          <View
            onLayout={onLayoutRightSwipeView}
            style={[styles.leftRevealedViewContainer, rightSwipeViewContainerStyle]}>
            {rightSwipeView}
          </View>
        ) : null}
        {animationType === ESwipeType.RIGHT_FULL && rightFullSwipeView ? (
          <View
            style={[
              styles.leftRevealedViewContainer,
              styles.w100,
              rightFullSwipeViewContainerStyle,
            ]}>
            {rightFullSwipeView}
          </View>
        ) : null}
        {animationType === ESwipeType.LEFT_FULL && leftFullSwipeView ? (
          <View style={[styles.rightContainer, styles.w100, leftFullSwipeViewContainerStyle]}>
            {leftFullSwipeView}
          </View>
        ) : null}
      </View>
    );
  },
);
