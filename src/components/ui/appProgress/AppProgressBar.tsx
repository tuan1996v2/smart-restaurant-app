import React, { memo, useCallback, useEffect, useMemo } from 'react';
import {
  Text,
  TextInput,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useStyles } from '@/theme/useStyles';
import { createAppProgressBarStyles } from './AppProgressBar.styles';

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

export interface AppProgressBarProps {
  /** Normalized progress `0..1` updated on SharedValue without triggering React re-renders. */
  progress: SharedValue<number>;
  /** Optional cumulative downloaded bytes SharedValue. */
  bytesWritten?: SharedValue<number>;
  /** Optional expected total bytes SharedValue (`-1` if unknown). */
  totalBytes?: SharedValue<number>;
  label?: string;
  height?: number;
  showPercentage?: boolean;
  trackColor?: string;
  fillColor?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Zero-Re-Render Progress Bar + `%` readout running 100% on Reanimated 4 UI Thread.
 * Uses GPU `scaleX` + `translateX` on the bar and `AnimatedTextInput` for `%` text so streaming
 * file downloads or WebView progress updates never trigger React state renders.
 */
const AppProgressBar = memo(
  ({
    progress,
    bytesWritten,
    totalBytes,
    label,
    height,
    showPercentage = true,
    trackColor,
    fillColor,
    style,
  }: AppProgressBarProps) => {
    const styles = useStyles(createAppProgressBarStyles);
    const trackWidth = useSharedValue(0);
    const fallbackBytes = useSharedValue(0);

    const bytesSV = bytesWritten ?? fallbackBytes;
    const totalSV = totalBytes ?? fallbackBytes;
    const showBytes = Boolean(bytesWritten && totalBytes);

    useEffect(
      () => () => {
        cancelAnimation(progress);
        cancelAnimation(trackWidth);
      },
      [progress, trackWidth],
    );

    const handleTrackLayout = useCallback(
      (event: LayoutChangeEvent) => {
        trackWidth.value = event.nativeEvent.layout.width;
      },
      [trackWidth],
    );

    const barAnimatedStyle = useAnimatedStyle(() => {
      const clamped = Math.min(1, Math.max(0, progress.value));
      const w = trackWidth.value;
      return {
        transform: [{ translateX: -(w * (1 - clamped)) / 2 }, { scaleX: clamped }],
      };
    });

    const percentLabel = useDerivedValue(() => {
      const clamped = Math.min(1, Math.max(0, progress.value));
      const pct = Math.round(clamped * 100);
      if (!showBytes) {
        return `${pct}%`;
      }
      const writtenMb = Math.max(0, bytesSV.value / (1024 * 1024)).toFixed(2);
      const total = totalSV.value;
      if (total > 0) {
        const totalMb = (total / (1024 * 1024)).toFixed(2);
        return `${writtenMb} / ${totalMb} MB (${pct}%)`;
      }
      return `${writtenMb} MB`;
    }, [showBytes]);

    const animatedTextProps = useAnimatedProps(
      () =>
        ({
          text: percentLabel.value,
        } as unknown as TextInputProps),
    );

    const trackCustomStyle = useMemo(
      () => [
        styles.track,
        height !== undefined ? { height, borderRadius: height / 2 } : undefined,
        trackColor ? { backgroundColor: trackColor } : undefined,
      ],
      [styles.track, height, trackColor],
    );

    const fillCustomStyle = useMemo(
      () => [
        styles.fill,
        height !== undefined ? { borderRadius: height / 2 } : undefined,
        fillColor ? { backgroundColor: fillColor } : undefined,
      ],
      [styles.fill, height, fillColor],
    );

    return (
      <View style={[styles.wrapper, style]}>
        {Boolean(label || showPercentage) && (
          <View style={styles.headerRow}>
            {label ? <Text style={styles.labelText}>{label}</Text> : <View />}
            {showPercentage ? (
              <AnimatedTextInput
                editable={false}
                underlineColorAndroid="transparent"
                spellCheck={false}
                autoCorrect={false}
                pointerEvents="none"
                style={styles.percentInput}
                animatedProps={animatedTextProps}
                defaultValue={showBytes ? '0.00 MB (0%)' : '0%'}
              />
            ) : null}
          </View>
        )}

        <View style={trackCustomStyle} onLayout={handleTrackLayout}>
          <Animated.View style={[fillCustomStyle, barAnimatedStyle]} />
        </View>
      </View>
    );
  },
);

AppProgressBar.displayName = 'AppProgressBar';

export default AppProgressBar;
