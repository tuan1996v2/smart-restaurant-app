import React, { memo, useCallback, useEffect, useMemo } from 'react';
import {
  Pressable,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Animated, {
  cancelAnimation,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useStyles } from '@/theme/useStyles';
import { hapticFeedback } from '@/utils/haptics';
import { type AtomSize } from '../appSwitch/AppSwitch.styles';
import { CHECKBOX_METRICS, createAppCheckboxStyles } from './AppCheckbox.styles';

export interface AppCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  size?: AtomSize;
  disabled?: boolean;
  haptic?: boolean;
  color?: string;
  label?: string;
  description?: string;
  style?: StyleProp<ViewStyle>;
}

const HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 };

/**
 * 120 FPS Reanimated 4 Checkbox atom with spring check pop, haptic feedback, and sm/md/lg sizes.
 */
const AppCheckbox: React.FC<AppCheckboxProps> = memo(
  ({
    checked,
    onChange,
    size = 'md',
    disabled = false,
    haptic = true,
    color,
    label,
    description,
    style,
  }) => {
    const styles = useStyles(createAppCheckboxStyles);
    const mode = useThemeStore(state => state.mode);
    const theme = ThemeTokens[mode] || ThemeTokens.light;

    const metrics = CHECKBOX_METRICS[size];
    const activeColor = color ?? theme.primary;
    const uncheckedBg = theme.card;
    const uncheckedBorder = theme.border;

    const progress = useSharedValue(checked ? 1 : 0);

    useEffect(() => {
      progress.value = withSpring(checked ? 1 : 0, { damping: 16, stiffness: 280, mass: 0.55 });
    }, [checked, progress]);

    useEffect(
      () => () => {
        cancelAnimation(progress);
      },
      [progress],
    );

    const handlePress = useCallback(() => {
      if (disabled) return;
      if (haptic) {
        hapticFeedback.selection();
      }
      onChange(!checked);
    }, [checked, disabled, haptic, onChange]);

    const boxAnimatedStyle = useAnimatedStyle(() => ({
      backgroundColor: interpolateColor(progress.value, [0, 1], [uncheckedBg, activeColor]),
      borderColor: interpolateColor(progress.value, [0, 1], [uncheckedBorder, activeColor]),
    }));

    const checkAnimatedStyle = useAnimatedStyle(() => ({
      opacity: progress.value,
      transform: [{ scale: progress.value }],
    }));

    const boxGeometryStyle = useMemo<ViewStyle>(
      () => ({
        width: metrics.box,
        height: metrics.box,
        borderRadius: metrics.radius,
      }),
      [metrics.box, metrics.radius],
    );

    const checkmarkFontStyle = useMemo<TextStyle>(
      () => ({
        fontSize: metrics.font,
      }),
      [metrics.font],
    );

    return (
      <Pressable
        onPress={handlePress}
        disabled={disabled}
        hitSlop={HIT_SLOP}
        style={[styles.row, disabled && styles.disabled, style]}
        accessibilityRole="checkbox"
        accessibilityState={{ checked, disabled }}>
        <Animated.View style={[styles.box, boxGeometryStyle, boxAnimatedStyle]}>
          <Animated.View style={checkAnimatedStyle}>
            <Text style={[styles.checkmark, checkmarkFontStyle]}>✓</Text>
          </Animated.View>
        </Animated.View>
        {(label || description) && (
          <View style={styles.labelGroup}>
            {Boolean(label) && <Text style={styles.label}>{label}</Text>}
            {Boolean(description) && <Text style={styles.description}>{description}</Text>}
          </View>
        )}
      </Pressable>
    );
  },
);

AppCheckbox.displayName = 'AppCheckbox';

export default AppCheckbox;
