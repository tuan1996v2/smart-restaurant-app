import React, { memo, useCallback, useEffect, useMemo } from 'react';
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useStyles } from '@/theme/useStyles';
import { hapticFeedback } from '@/utils/haptics';
import { createAppSwitchStyles, SWITCH_METRICS, type AtomSize } from './AppSwitch.styles';

export interface AppSwitchProps {
  value: boolean;
  onValueChange: (nextValue: boolean) => void;
  size?: AtomSize;
  disabled?: boolean;
  haptic?: boolean;
  activeColor?: string;
  label?: string;
  description?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 };

/**
 * 120 FPS Reanimated 4 Switch atom with Dark/Light theme support, haptic feedback, and sm/md/lg sizes.
 */
const AppSwitch: React.FC<AppSwitchProps> = memo(
  ({
    value,
    onValueChange,
    size = 'md',
    disabled = false,
    haptic = true,
    activeColor,
    label,
    description,
    style,
    accessibilityLabel,
  }) => {
    const styles = useStyles(createAppSwitchStyles);
    const mode = useThemeStore(state => state.mode);
    const theme = ThemeTokens[mode] || ThemeTokens.light;

    const metrics = SWITCH_METRICS[size];
    const resolvedActiveColor = activeColor ?? theme.primary;
    const inactiveColor = theme.divider;
    const maxTravel = metrics.width - metrics.thumb - metrics.padding * 2;

    const progress = useSharedValue(value ? 1 : 0);

    useEffect(() => {
      progress.value = withSpring(value ? 1 : 0, { damping: 18, stiffness: 260, mass: 0.6 });
    }, [value, progress]);

    useEffect(
      () => () => {
        cancelAnimation(progress);
      },
      [progress],
    );

    const handleToggle = useCallback(() => {
      if (disabled) return;
      if (haptic) {
        hapticFeedback.selection();
      }
      onValueChange(!value);
    }, [disabled, haptic, onValueChange, value]);

    const trackAnimatedStyle = useAnimatedStyle(() => ({
      backgroundColor: interpolateColor(
        progress.value,
        [0, 1],
        [inactiveColor, resolvedActiveColor],
      ),
    }));

    const thumbAnimatedStyle = useAnimatedStyle(() => ({
      transform: [
        { translateX: progress.value * maxTravel },
        { scale: withTiming(1, { duration: 80 }) },
      ],
    }));

    const trackGeometryStyle = useMemo<ViewStyle>(
      () => ({
        width: metrics.width,
        height: metrics.height,
        borderRadius: metrics.height / 2,
        paddingHorizontal: metrics.padding,
      }),
      [metrics],
    );

    const thumbGeometryStyle = useMemo<ViewStyle>(
      () => ({
        width: metrics.thumb,
        height: metrics.thumb,
        borderRadius: metrics.thumb / 2,
      }),
      [metrics.thumb],
    );

    const switchControl = (
      <Pressable
        onPress={handleToggle}
        disabled={disabled}
        hitSlop={HIT_SLOP}
        accessibilityRole="switch"
        accessibilityState={{ checked: value, disabled }}
        accessibilityLabel={accessibilityLabel ?? label ?? 'Toggle switch'}>
        <Animated.View
          style={[
            styles.track,
            trackGeometryStyle,
            trackAnimatedStyle,
            disabled && styles.disabled,
          ]}>
          <Animated.View style={[styles.thumb, thumbGeometryStyle, thumbAnimatedStyle]} />
        </Animated.View>
      </Pressable>
    );

    if (!label && !description) {
      return <View style={style}>{switchControl}</View>;
    }

    return (
      <Pressable
        onPress={handleToggle}
        disabled={disabled}
        style={[styles.row, style]}
        accessibilityRole="switch"
        accessibilityState={{ checked: value, disabled }}>
        <View style={styles.labelGroup}>
          {Boolean(label) && <Text style={styles.label}>{label}</Text>}
          {Boolean(description) && <Text style={styles.description}>{description}</Text>}
        </View>
        {switchControl}
      </Pressable>
    );
  },
);

AppSwitch.displayName = 'AppSwitch';

export default AppSwitch;
