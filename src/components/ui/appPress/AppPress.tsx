import React, { ReactNode, useMemo, useRef, useCallback, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Pressable,
  PressableProps,
  LayoutChangeEvent,
  StyleProp,
  ViewStyle,
  ColorValue,
  GestureResponderEvent,
} from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { hapticFeedback } from '@/utils/haptics';

export interface AppPressProps
  extends Omit<PressableProps, 'onPress' | 'children' | 'style' | 'disabled'> {
  onPress?: () => void;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  rippleColor?: ColorValue;
  rippleOpacity?: number;
  rippleDuration?: number;
  debounceTime?: number;
  disabled?: boolean;
  disableAnimation?: boolean;
  haptic?: boolean;
}

const AppPressSimple = ({
  onPress,
  children,
  style,
  debounceTime = 500,
  disabled = false,
  haptic = false,
  ...rest
}: Omit<
  AppPressProps,
  'rippleColor' | 'rippleOpacity' | 'rippleDuration' | 'disableAnimation'
>) => {
  const lastPressTime = useRef(0);

  const handlePress = useCallback(() => {
    if (disabled) return;

    const now = Date.now();
    if (now - lastPressTime.current < debounceTime) {
      return;
    }

    lastPressTime.current = now;
    if (haptic) {
      hapticFeedback.light();
    }
    onPress?.();
  }, [disabled, debounceTime, haptic, onPress]);

  const flattenedStyle = useMemo(() => [styles.container, style], [style]);

  return (
    <Pressable {...rest} onPress={handlePress} disabled={disabled} style={flattenedStyle}>
      {children}
    </Pressable>
  );
};

const AppPressRipple = ({
  onPress,
  children,
  style,
  rippleColor = 'rgba(255, 255, 255, 0.4)',
  rippleOpacity = 0.4,
  rippleDuration = 400,
  debounceTime = 500,
  disabled = false,
  haptic = false,
  onLayout: externalOnLayout,
  ...rest
}: Omit<AppPressProps, 'disableAnimation'>) => {
  const radius = useSharedValue(0);
  const centerX = useSharedValue(0);
  const centerY = useSharedValue(0);
  const progress = useSharedValue(0);

  useEffect(
    () => () => {
      cancelAnimation(progress);
    },
    [progress],
  );

  // Tính radius 1 lần khi layout thay vì Math.sqrt ở mỗi frame animation
  const onLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const { width, height } = event.nativeEvent.layout;
      radius.value = Math.sqrt(width * width + height * height);
      externalOnLayout?.(event);
    },
    [radius, externalOnLayout],
  );

  const rippleStyle = useAnimatedStyle(() => {
    const r = radius.value;
    const diameter = r * 2;

    return {
      width: diameter,
      height: diameter,
      borderRadius: r,
      backgroundColor: rippleColor,
      position: 'absolute',
      top: centerY.value - r,
      left: centerX.value - r,
      opacity: interpolate(progress.value, [0, 0.5, 1], [0, rippleOpacity, 0], Extrapolation.CLAMP),
      transform: [{ scale: progress.value }],
    };
  });

  const lastPressTime = useRef(0);

  const handlePress = useCallback(
    (event: GestureResponderEvent) => {
      if (disabled) return;

      centerX.value = event.nativeEvent.locationX;
      centerY.value = event.nativeEvent.locationY;
      progress.value = 0;
      progress.value = withTiming(1, { duration: rippleDuration });

      const now = Date.now();
      if (now - lastPressTime.current < debounceTime) {
        return;
      }

      lastPressTime.current = now;
      if (haptic) {
        hapticFeedback.light();
      }
      onPress?.();
    },
    [disabled, debounceTime, rippleDuration, haptic, onPress, centerX, centerY, progress],
  );

  const flattenedStyle = useMemo(() => [styles.container, style], [style]);

  return (
    <Pressable
      {...rest}
      onPress={handlePress}
      disabled={disabled}
      onLayout={onLayout}
      style={flattenedStyle}>
      {children}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Animated.View style={rippleStyle} />
      </View>
    </Pressable>
  );
};

const AppPress = ({
  disableAnimation = false,
  rippleColor,
  rippleOpacity,
  rippleDuration,
  ...rest
}: AppPressProps) => {
  if (disableAnimation) {
    return <AppPressSimple {...rest} />;
  }
  return (
    <AppPressRipple
      {...rest}
      rippleColor={rippleColor}
      rippleOpacity={rippleOpacity}
      rippleDuration={rippleDuration}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
});

// TỐI ƯU 4: Dùng custom comparator nếu cần (nhưng chuẩn nhất là fix ở Component Cha)
export default React.memo(AppPress);
