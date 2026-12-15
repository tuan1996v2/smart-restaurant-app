import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useStyles } from '@/theme/useStyles';
import { hapticFeedback } from '@/utils/haptics';
import {
  AVATAR_METRICS,
  createAppAvatarStyles,
  getAvatarInitials,
  pickAvatarColor,
  type AvatarSize,
  type AvatarStatus,
} from './AppAvatar.styles';

export interface AppAvatarProps {
  name?: string;
  uri?: string;
  size?: AvatarSize;
  status?: AvatarStatus;
  backgroundColor?: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Standardized Avatar atom powered by expo-image (memory-disk cache) with automatic deterministic initials fallback.
 */
const AppAvatar: React.FC<AppAvatarProps> = memo(
  ({ name = 'User', uri, size = 'md', status, backgroundColor, onPress, style }) => {
    const styles = useStyles(createAppAvatarStyles);
    const mode = useThemeStore(state => state.mode);
    const theme = ThemeTokens[mode] || ThemeTokens.light;

    const [imgFailed, setImgFailed] = useState(false);

    useEffect(() => {
      setImgFailed(false);
    }, [uri]);

    const handleImgError = useCallback(() => {
      setImgFailed(true);
    }, []);

    const handlePress = useCallback(() => {
      if (!onPress) return;
      hapticFeedback.light();
      onPress();
    }, [onPress]);

    const metrics = AVATAR_METRICS[size];
    const resolvedBg = useMemo(
      () => backgroundColor ?? pickAvatarColor(name),
      [backgroundColor, name],
    );
    const initials = useMemo(() => getAvatarInitials(name), [name]);

    const circleDynamicStyle = useMemo<ViewStyle>(
      () => ({
        width: metrics.box,
        height: metrics.box,
        borderRadius: metrics.box / 2,
        backgroundColor: resolvedBg,
      }),
      [metrics.box, resolvedBg],
    );

    const initialsDynamicStyle = useMemo<TextStyle>(
      () => ({
        fontSize: metrics.font,
      }),
      [metrics.font],
    );

    const statusDotDynamicStyle = useMemo<ViewStyle | undefined>(() => {
      if (!status) return undefined;
      const dotColor =
        status === 'online' ? theme.success : status === 'busy' ? theme.error : theme.textMuted;
      return {
        width: metrics.dot,
        height: metrics.dot,
        borderRadius: metrics.dot / 2,
        borderWidth: metrics.dotBorder,
        backgroundColor: dotColor,
      };
    }, [status, metrics.dot, metrics.dotBorder, theme.success, theme.error, theme.textMuted]);

    const showImage = Boolean(uri && !imgFailed);

    const body = (
      <View style={[styles.wrapper, style]}>
        <View style={[styles.circle, circleDynamicStyle]}>
          {showImage ? (
            <ExpoImage
              source={uri}
              style={styles.image}
              contentFit="cover"
              cachePolicy="memory-disk"
              decodeFormat="rgb"
              transition={120}
              onError={handleImgError}
            />
          ) : (
            <Text style={[styles.initials, initialsDynamicStyle]}>{initials}</Text>
          )}
        </View>
        {status && statusDotDynamicStyle ? (
          <View style={[styles.statusDot, statusDotDynamicStyle]} />
        ) : null}
      </View>
    );

    if (onPress) {
      return (
        <Pressable onPress={handlePress} accessibilityRole="button" accessibilityLabel={name}>
          {body}
        </Pressable>
      );
    }

    return body;
  },
);

AppAvatar.displayName = 'AppAvatar';

export default AppAvatar;
