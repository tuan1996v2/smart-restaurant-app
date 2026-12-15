import React, { memo, useCallback, useMemo } from 'react';
import {
  Pressable,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useStyles } from '@/theme/useStyles';
import { hapticFeedback } from '@/utils/haptics';
import { type AtomSize } from '../appSwitch/AppSwitch.styles';
import {
  createAppTagStyles,
  resolveTagColors,
  TAG_SIZE_METRICS,
  type TagTone,
  type TagVariant,
} from './AppTag.styles';

export interface AppTagProps {
  label: string;
  variant?: TagVariant;
  tone?: TagTone;
  size?: AtomSize;
  selected?: boolean;
  haptic?: boolean;
  onPress?: () => void;
  onRemove?: () => void;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

const REMOVE_HIT_SLOP = { top: 6, bottom: 6, left: 6, right: 6 };

/**
 * Standardized Tag / Chip / Badge atom with soft/solid/outline variants, semantic tones, and optional remove action.
 */
const AppTag: React.FC<AppTagProps> = memo(
  ({
    label,
    variant = 'soft',
    tone = 'primary',
    size = 'md',
    selected = false,
    haptic = true,
    onPress,
    onRemove,
    style,
    textStyle,
  }) => {
    const styles = useStyles(createAppTagStyles);
    const mode = useThemeStore(state => state.mode);
    const theme = ThemeTokens[mode] || ThemeTokens.light;

    const metrics = TAG_SIZE_METRICS[size];
    const palette = useMemo(
      () => resolveTagColors(theme, tone, variant, selected),
      [theme, tone, variant, selected],
    );

    const handlePress = useCallback(() => {
      if (!onPress) return;
      if (haptic) hapticFeedback.selection();
      onPress();
    }, [haptic, onPress]);

    const handleRemove = useCallback(() => {
      if (!onRemove) return;
      if (haptic) hapticFeedback.light();
      onRemove();
    }, [haptic, onRemove]);

    const boxDynamicStyle = useMemo<ViewStyle>(
      () => ({
        backgroundColor: palette.bg,
        borderColor: palette.border,
        paddingHorizontal: metrics.padH,
        paddingVertical: metrics.padV,
        borderRadius: metrics.radius,
      }),
      [palette, metrics],
    );

    const textDynamicStyle = useMemo<TextStyle>(
      () => ({
        color: palette.text,
        fontSize: metrics.font,
      }),
      [palette.text, metrics.font],
    );

    const content = (
      <>
        <Text style={[styles.label, textDynamicStyle, textStyle]} numberOfLines={1}>
          {label}
        </Text>
        {onRemove ? (
          <Pressable
            onPress={handleRemove}
            hitSlop={REMOVE_HIT_SLOP}
            style={styles.removeBtn}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${label}`}>
            <Text style={[styles.removeText, textDynamicStyle]}>✕</Text>
          </Pressable>
        ) : null}
      </>
    );

    if (onPress) {
      return (
        <Pressable
          onPress={handlePress}
          style={[styles.container, boxDynamicStyle, style]}
          accessibilityRole="button"
          accessibilityState={{ selected }}>
          {content}
        </Pressable>
      );
    }

    return <View style={[styles.container, boxDynamicStyle, style]}>{content}</View>;
  },
);

AppTag.displayName = 'AppTag';

export default AppTag;
