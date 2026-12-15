import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  cancelAnimation,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { runOnJS } from 'react-native-worklets';
import { Gesture } from 'react-native-gesture-handler';
import { ANIMATION_DURATION, EDraggingDirection } from '../constants';
import type { TItemKey } from '../types';

export const usePanXGesture = (
  leftSwipeViewWidth: SharedValue<number>,
  rightSwipeViewWidth: SharedValue<number>,
  id: string | number,
  onLeftFullSwipe: ((key: TItemKey) => void) | undefined,
  onRightFullSwipe: ((key: TItemKey) => void) | undefined,
  isLeftSwipe: boolean,
  isRightSwipe: boolean,
  isLeftFullSwipe: boolean,
  isRightFullSwipe: boolean,
  itemWidth: SharedValue<number>,
) => {
  const offsetX = useSharedValue(0);
  const startX = useSharedValue(0);
  const dragDirectionShared = useSharedValue(EDraggingDirection.none);

  // Giữ id và callback trong ref để panXGesture KHÔNG bị tạo lại khi FlashList recycle cell
  const latestRef = useRef({ id, onLeftFullSwipe, onRightFullSwipe });
  latestRef.current = { id, onLeftFullSwipe, onRightFullSwipe };

  const triggerLeftFullSwipe = useCallback(() => {
    const { id: curId, onLeftFullSwipe: cb } = latestRef.current;
    cb?.(curId);
  }, []);

  const triggerRightFullSwipe = useCallback(() => {
    const { id: curId, onRightFullSwipe: cb } = latestRef.current;
    cb?.(curId);
  }, []);

  // Reset swipe state when FlashList recycles cell for a different item id
  useEffect(() => {
    cancelAnimation(offsetX);
    offsetX.value = 0;
    startX.value = 0;
    dragDirectionShared.value = EDraggingDirection.none;
  }, [id, offsetX, startX, dragDirectionShared]);

  useEffect(
    () => () => {
      cancelAnimation(offsetX);
    },
    [offsetX],
  );

  const panXGesture = useMemo(() => {
    const resetOffsets = (duration?: number) => {
      'worklet';
      if (duration) {
        offsetX.value = withTiming(0, { duration });
      } else {
        offsetX.value = 0;
      }
      startX.value = 0;
    };

    const getLeftPanX = (value: number) => {
      'worklet';
      return -value;
    };

    return Gesture.Pan()
      .activeOffsetX([-12, 12])
      .failOffsetY([-10, 10])
      .onUpdate(e => {
        'worklet';
        const dragX = startX.value + e.translationX;
        dragDirectionShared.value =
          dragX > 0
            ? EDraggingDirection.right
            : dragX < 0
            ? EDraggingDirection.left
            : EDraggingDirection.none;

        if (dragDirectionShared.value === EDraggingDirection.right) {
          const rightW = rightSwipeViewWidth.value;
          if ((!isRightSwipe || rightW <= 0) && !isRightFullSwipe) {
            return;
          }
          if (dragX > 0) {
            if (isRightSwipe && dragX > rightW) {
              return;
            }
            offsetX.value = dragX;
          } else {
            resetOffsets();
          }
        }
        if (dragDirectionShared.value === EDraggingDirection.left) {
          const leftW = leftSwipeViewWidth.value;
          if ((!isLeftSwipe || leftW <= 0) && !isLeftFullSwipe) {
            return;
          }
          if (dragX < 0) {
            if (isLeftSwipe && getLeftPanX(dragX) > leftW) {
              return;
            }
            offsetX.value = dragX;
          } else {
            resetOffsets();
          }
        }
      })
      .onEnd(() => {
        'worklet';
        if (dragDirectionShared.value === EDraggingDirection.right) {
          const rightW = rightSwipeViewWidth.value;
          const totalW = itemWidth.value;

          if (isRightSwipe && rightW > 0) {
            if (offsetX.value >= rightW / 2) {
              offsetX.value = withTiming(rightW, { duration: ANIMATION_DURATION });
              startX.value = rightW;
            } else {
              resetOffsets(ANIMATION_DURATION);
            }
          }

          if (isRightFullSwipe && totalW > 0) {
            if (offsetX.value >= totalW / 2) {
              offsetX.value = withTiming(totalW, { duration: ANIMATION_DURATION }, finished => {
                if (finished) {
                  runOnJS(triggerRightFullSwipe)();
                }
              });
              startX.value = totalW;
            } else {
              resetOffsets(ANIMATION_DURATION);
            }
          }
        } else if (dragDirectionShared.value === EDraggingDirection.left) {
          const leftW = leftSwipeViewWidth.value;
          const totalW = itemWidth.value;

          if (isLeftSwipe && leftW > 0) {
            if (getLeftPanX(offsetX.value) >= leftW / 2) {
              offsetX.value = withTiming(-leftW, { duration: ANIMATION_DURATION });
              startX.value = -leftW;
            } else {
              resetOffsets(ANIMATION_DURATION);
            }
          }

          if (isLeftFullSwipe && totalW > 0) {
            if (getLeftPanX(offsetX.value) >= totalW / 2) {
              offsetX.value = withTiming(-totalW, { duration: ANIMATION_DURATION }, finished => {
                if (finished) {
                  runOnJS(triggerLeftFullSwipe)();
                }
              });
              startX.value = -totalW;
            } else {
              resetOffsets(ANIMATION_DURATION);
            }
          }
        } else {
          resetOffsets(ANIMATION_DURATION);
          dragDirectionShared.value = EDraggingDirection.none;
        }
      });
  }, [
    isLeftSwipe,
    isRightSwipe,
    isLeftFullSwipe,
    isRightFullSwipe,
    leftSwipeViewWidth,
    rightSwipeViewWidth,
    itemWidth,
    offsetX,
    startX,
    dragDirectionShared,
    triggerLeftFullSwipe,
    triggerRightFullSwipe,
  ]);

  const panXAnimatedStyles = useAnimatedStyle(() => ({
    transform: [{ translateX: offsetX.value }],
  }));

  return {
    panXAnimatedStyles,
    panXGesture,
  };
};
