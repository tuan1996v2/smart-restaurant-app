import React, { ReactNode, useMemo, useRef, useCallback, useEffect } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
  Pressable,
  ViewStyle,
  TextStyle,
  StyleProp,
  ColorValue,
} from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { s, vs, fs, ms } from '@/theme/Responsive';
import { hapticFeedback } from '@/utils/haptics';

export type AppButtonSize = 'sm' | 'md' | 'lg';

export interface AppButtonProps {
  onPress?: () => void;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  color?: ColorValue;
  bottomColor?: ColorValue;
  depth?: number;
  size?: AppButtonSize;
  disabled?: boolean;
  loading?: boolean;
  disableAnimation?: boolean;
  debounceTime?: number;
  haptic?: boolean;
  title?: string;
  testID?: string;
  accessibilityLabel?: string;
}

const SPRING_CONFIG = {
  damping: 15,
  stiffness: 180,
  mass: 0.4,
};

const SIZE_PRESETS: Record<
  AppButtonSize,
  { paddingVertical: number; paddingHorizontal: number; fontSize: number; radius: number }
> = {
  sm: { paddingVertical: vs(8), paddingHorizontal: s(14), fontSize: fs(12), radius: ms(10) },
  md: { paddingVertical: vs(12), paddingHorizontal: s(18), fontSize: fs(14), radius: ms(12) },
  lg: { paddingVertical: vs(15), paddingHorizontal: s(22), fontSize: fs(16), radius: ms(14) },
};

const AppButton: React.FC<AppButtonProps> = ({
  onPress,
  children,
  style,
  contentStyle,
  textStyle,
  color,
  bottomColor,
  depth = vs(4),
  size = 'md',
  disabled = false,
  loading = false,
  disableAnimation = false,
  debounceTime = 0,
  haptic = true,
  title,
  testID,
  accessibilityLabel,
}) => {
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const isDisabled = disabled || loading;

  const finalColor = color || theme.primary;
  const finalBottomColor =
    bottomColor || (mode === 'light' ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.16)');
  const preset = SIZE_PRESETS[size];
  const effectiveDepth = disableAnimation ? 0 : Math.max(0, depth);

  const translateY = useSharedValue(0);
  const lastPressTime = useRef<number>(0);

  useEffect(
    () => () => {
      cancelAnimation(translateY);
    },
    [translateY],
  );

  const memoizedStyles = useMemo(() => {
    const activeSurfaceColor = isDisabled ? theme.disabled : finalColor;
    const activeBottomColor = isDisabled ? theme.disabledBottom : finalBottomColor;

    return {
      wrapper: [style, isDisabled && styles.disabledOpacity],
      depthShell: [
        styles.depthShell,
        {
          backgroundColor: activeBottomColor,
          borderRadius: preset.radius,
          paddingBottom: effectiveDepth,
        },
      ],
      surface: [
        styles.surface,
        {
          backgroundColor: activeSurfaceColor,
          borderRadius: preset.radius,
          paddingVertical: preset.paddingVertical,
          paddingHorizontal: preset.paddingHorizontal,
          borderColor: theme.glassBorder,
        },
        contentStyle,
      ],
      text: [
        styles.text,
        {
          fontSize: preset.fontSize,
          color: isDisabled ? theme.disabledText : theme.textInverted,
        },
        textStyle,
      ],
    };
  }, [
    finalColor,
    finalBottomColor,
    effectiveDepth,
    preset,
    isDisabled,
    style,
    contentStyle,
    textStyle,
    theme,
  ]);

  const animatedSurfaceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const handlePressIn = useCallback(() => {
    if (isDisabled || disableAnimation || effectiveDepth === 0) return;
    translateY.value = withSpring(effectiveDepth, SPRING_CONFIG);
  }, [isDisabled, disableAnimation, effectiveDepth, translateY]);

  const handlePressOut = useCallback(() => {
    if (isDisabled || disableAnimation || effectiveDepth === 0) return;
    translateY.value = withSpring(0, SPRING_CONFIG);
  }, [isDisabled, disableAnimation, effectiveDepth, translateY]);

  const handlePress = useCallback(() => {
    if (isDisabled) return;

    if (debounceTime > 0) {
      const now = Date.now();
      if (now - lastPressTime.current < debounceTime) return;
      lastPressTime.current = now;
    }

    if (haptic) {
      hapticFeedback.light();
    }
    onPress?.();
  }, [isDisabled, debounceTime, haptic, onPress]);

  return (
    <View style={memoizedStyles.wrapper}>
      <View style={memoizedStyles.depthShell}>
        <Animated.View style={animatedSurfaceStyle}>
          <Pressable
            testID={testID}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel ?? title}
            accessibilityState={{ disabled: isDisabled, busy: loading }}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            onPress={handlePress}
            disabled={isDisabled}
            unstable_pressDelay={0}
            hitSlop={s(6)}
            style={memoizedStyles.surface}>
            <View style={styles.contentContainer}>
              {loading ? (
                <ActivityIndicator size="small" color={theme.textInverted} />
              ) : title ? (
                <Text
                  style={memoizedStyles.text}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}>
                  {title}
                </Text>
              ) : typeof children === 'string' ? (
                <Text
                  style={memoizedStyles.text}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}>
                  {children}
                </Text>
              ) : (
                children
              )}
            </View>
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  disabledOpacity: {
    opacity: 0.6,
  },
  depthShell: {
    overflow: 'hidden',
  },
  surface: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  contentContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontWeight: '700',
    textAlign: 'center',
    includeFontPadding: false,
  },
});

export default React.memo(AppButton);
