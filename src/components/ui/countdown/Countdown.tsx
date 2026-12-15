import React, { useEffect, useMemo, useRef, memo } from 'react';
import {
  StyleSheet,
  TextInput,
  TextInputProps,
  View,
  AppState,
  AppStateStatus,
  StyleProp,
  TextStyle,
  ViewStyle,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  useDerivedValue,
} from 'react-native-reanimated';
import { AppTheme } from '@/theme/Colors';
import { useStyles } from '@/theme/useStyles';
import { fs, s } from '@/theme/Responsive';

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

const formatDuration = (seconds: number, prefix: string, suffix: string) => {
  const safeTime = Math.max(0, seconds);
  const minutes = Math.floor(safeTime / 60);
  const remSeconds = Math.floor(safeTime % 60);
  const mStr = minutes < 10 ? `0${minutes}` : `${minutes}`;
  const sStr = remSeconds < 10 ? `0${remSeconds}` : `${remSeconds}`;
  return `${prefix}${mStr}:${sStr}${suffix}`;
};

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    timerText: {
      fontSize: fs(14),
      fontWeight: 'bold',
      color: theme.text,
      textAlign: 'center',
      paddingVertical: 0,
      paddingHorizontal: s(4),
      includeFontPadding: false,
      minWidth: s(60),
    },
  });

interface CountdownProps {
  initialSeconds: number;
  onFinished?: () => void;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  prefix?: string;
  suffix?: string;
}

const Countdown = memo(
  ({ initialSeconds, onFinished, style, textStyle, prefix = '', suffix = '' }: CountdownProps) => {
    const styles = useStyles(createStyles);
    const endTime = useSharedValue(Date.now() + initialSeconds * 1000);
    const remainingTime = useSharedValue(initialSeconds);
    const appState = useRef<string | null | undefined>(AppState.currentState);
    const onFinishedRef = useRef(onFinished);
    onFinishedRef.current = onFinished;

    const initialDisplay = useMemo(
      () => formatDuration(initialSeconds, prefix, suffix),
      [initialSeconds, prefix, suffix],
    );

    const timeString = useDerivedValue(() => {
      const time = Math.max(0, remainingTime.value);
      const minutes = Math.floor(time / 60);
      const seconds = Math.floor(time % 60);

      const mStr = minutes < 10 ? `0${minutes}` : `${minutes}`;
      const sStr = seconds < 10 ? `0${seconds}` : `${seconds}`;

      return `${prefix}${mStr}:${sStr}${suffix}`;
    }, [prefix, suffix]);

    const animatedProps = useAnimatedProps(
      () =>
        ({
          text: timeString.value,
        } as unknown as TextInputProps),
    );

    useEffect(() => {
      endTime.value = Date.now() + initialSeconds * 1000;
      remainingTime.value = initialSeconds;

      let finishedFired = false;
      const syncAndCheck = () => {
        const now = Date.now();
        const diff = Math.max(0, Math.floor((endTime.value - now) / 1000));
        remainingTime.value = diff;

        if (diff <= 0 && !finishedFired) {
          finishedFired = true;
          clearInterval(interval);
          onFinishedRef.current?.();
        }
      };

      const interval = setInterval(syncAndCheck, 1000);

      const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
        if (
          appState.current &&
          /inactive|background/.test(appState.current) &&
          nextAppState === 'active'
        ) {
          syncAndCheck();
        }
        appState.current = nextAppState;
      });

      return () => {
        clearInterval(interval);
        subscription.remove();
      };
    }, [initialSeconds, endTime, remainingTime]);

    return (
      <View style={[styles.container, style]}>
        <AnimatedTextInput
          underlineColorAndroid="transparent"
          editable={false}
          autoCorrect={false}
          spellCheck={false}
          style={[styles.timerText, textStyle]}
          animatedProps={animatedProps}
          defaultValue={initialDisplay}
          pointerEvents="none"
        />
      </View>
    );
  },
);

export default Countdown;
