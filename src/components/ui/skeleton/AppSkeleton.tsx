/* eslint-disable react-native/no-unused-styles */
import React, { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  StyleSheet,
  View,
  ViewStyle,
  StyleProp,
  LayoutChangeEvent,
  DimensionValue,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { s, vs } from '@/theme/Responsive';
import { useStyles } from '@/theme/useStyles';
import { useThemeStore } from '@/store/useThemeStore';
import { AppTheme } from '@/theme/Colors';

interface Props {
  width?: DimensionValue;
  height?: DimensionValue;
  style?: StyleProp<ViewStyle>;
}

const SHIMMER_LOCATIONS = [0, 0.5, 1] as const;
const SHIMMER_START = { x: 0, y: 0.5 } as const;
const SHIMMER_END = { x: 1, y: 0.5 } as const;
const SHIMMER_COLORS_LIGHT = ['transparent', 'rgba(255,255,255,0.6)', 'transparent'] as const;
const SHIMMER_COLORS_DARK = ['transparent', 'rgba(255,255,255,0.12)', 'transparent'] as const;

const AppSkeleton = ({ width = '100%', height = vs(20), style }: Props) => {
  const styles = useStyles(createStyles);
  const mode = useThemeStore(state => state.mode);
  const translateX = useSharedValue(0);
  const hasAnimated = useRef(false);

  useEffect(
    () => () => {
      cancelAnimation(translateX);
    },
    [translateX],
  );

  const onLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const { width: layoutWidth } = event.nativeEvent.layout;

      if (layoutWidth > 0 && !hasAnimated.current) {
        hasAnimated.current = true;

        const shimmerWidth = layoutWidth * 0.7;
        translateX.value = -shimmerWidth;

        translateX.value = withRepeat(
          withTiming(layoutWidth + shimmerWidth, { duration: 1500 }),
          -1,
          false,
        );
      }
    },
    [translateX],
  );

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const containerStyle = useMemo(
    () => [styles.container, { width, height }, style],
    [styles.container, width, height, style],
  );

  const shimmerColors = mode === 'dark' ? SHIMMER_COLORS_DARK : SHIMMER_COLORS_LIGHT;

  return (
    <View style={containerStyle} onLayout={onLayout}>
      <Animated.View style={[StyleSheet.absoluteFill, animatedStyle]}>
        <LinearGradient
          colors={shimmerColors}
          locations={SHIMMER_LOCATIONS}
          start={SHIMMER_START}
          end={SHIMMER_END}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
};

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      borderRadius: s(8),
      overflow: 'hidden',
      backgroundColor: theme.inputBg,
    },
  });

export default memo(AppSkeleton);
