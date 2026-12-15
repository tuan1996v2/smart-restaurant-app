import React, { useEffect } from 'react';
import {
  StyleSheet,
  TextInput,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Animated, {
  cancelAnimation,
  type SharedValue,
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { s, vs, fs } from '@/theme/Responsive';
import { useStyles } from '@/theme/useStyles';
import { AppTheme } from '@/theme/Colors';

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

interface Props {
  elapsedTime: SharedValue<number>;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

export const RecordingTimer = React.memo(function RecordingTimer({
  elapsedTime,
  style,
  textStyle,
}: Props) {
  const styles = useStyles(createStyles);
  const pulseOpacity = useSharedValue(0);

  // Chỉ khởi động/hủy withRepeat đúng 1 lần khi trạng thái ghi hình đổi (0 churn trên UI thread)
  useAnimatedReaction(
    () => elapsedTime.value > 0,
    (isActive, prevActive) => {
      if (isActive && !prevActive) {
        pulseOpacity.value = 1;
        pulseOpacity.value = withRepeat(withTiming(0.3, { duration: 800 }), -1, true);
      } else if (!isActive && prevActive) {
        cancelAnimation(pulseOpacity);
        pulseOpacity.value = 0;
      }
    },
    [elapsedTime, pulseOpacity],
  );

  useEffect(
    () => () => {
      cancelAnimation(pulseOpacity);
    },
    [pulseOpacity],
  );

  const animatedProps = useAnimatedProps(() => {
    const totalSeconds = Math.floor(elapsedTime.value / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    const mm = minutes.toString().padStart(2, '0') || '00';
    const ss = seconds.toString().padStart(2, '0') || '00';

    return {
      text: `${mm}:${ss}`,
    } as unknown as TextInputProps;
  });

  const containerStyle = useAnimatedStyle(() => ({
    opacity: elapsedTime.value > 0 ? 1 : 0,
    transform: [{ scale: elapsedTime.value > 0 ? 1 : 0.8 }],
  }));

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: pulseOpacity.value,
  }));

  return (
    <Animated.View style={[styles.container, style, containerStyle]} pointerEvents="none">
      <Animated.View style={[styles.dot, pulseStyle]} />
      <AnimatedTextInput
        underlineColorAndroid="transparent"
        editable={false}
        defaultValue="00:00"
        style={[styles.timer, textStyle]}
        animatedProps={animatedProps}
      />
    </Animated.View>
  );
});

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: 'rgba(0, 0, 0, 0.55)',
      paddingHorizontal: s(12),
      paddingVertical: vs(6),
      borderRadius: s(16),
      gap: s(6),
    },
    dot: {
      width: s(8),
      height: s(8),
      borderRadius: s(4),
      backgroundColor: theme.error,
    },
    timer: {
      color: theme.textInverted,
      fontSize: fs(15),
      fontWeight: '600',
      fontVariant: ['tabular-nums'],
      padding: 0,
      minWidth: s(45),
    },
  });
