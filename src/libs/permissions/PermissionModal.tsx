import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { BlurContainer } from '@/components/ui/blurContainer/BlurContainer';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { ms, vs } from '@/theme/Responsive';
import { useStyles } from '@/theme/useStyles';
import { hapticFeedback } from '@/utils/haptics';
import { createStyles } from './PermissionModal.styles';
import { PermissionModalRef, PermissionRationaleConfig, PermissionType } from './types';

const SHEET_HIDDEN_OFFSET = 320;
const IOS_EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1);

const renderPermissionSvg = (type: PermissionType, color: string) => {
  const iconSize = ms(28);
  switch (type) {
    case 'location':
      return (
        <Svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none">
          <Path
            d="M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.8 12 21 12 21Z"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx={12} cy={9.5} r={2.5} stroke={color} strokeWidth={2} />
        </Svg>
      );
    case 'camera':
      return (
        <Svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none">
          <Path
            d="M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8Z"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx={12} cy={12.5} r={3} stroke={color} strokeWidth={2} />
        </Svg>
      );
    case 'photo':
      return (
        <Svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none">
          <Rect x={3} y={4} width={18} height={16} rx={3} stroke={color} strokeWidth={2} />
          <Circle cx={8.5} cy={9.5} r={1.5} fill={color} />
          <Path
            d="m21 15-4.5-4.5a1.5 1.5 0 0 0-2.1 0L6 19"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </Svg>
      );
    case 'notification':
    default:
      return (
        <Svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none">
          <Path
            d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9Z"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M13.73 21a2 2 0 0 1-3.46 0"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </Svg>
      );
  }
};

export const PermissionModal = forwardRef<PermissionModalRef>((_, ref) => {
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();
  const mode = useThemeStore(state => state.mode);
  const currentTheme = ThemeTokens[mode] || ThemeTokens.light;

  const [visible, setVisible] = useState(false);
  const [config, setConfig] = useState<PermissionRationaleConfig | null>(null);
  const confirmCbRef = useRef<(() => void) | null>(null);
  const cancelCbRef = useRef<(() => void) | null>(null);
  const isClosingRef = useRef(false);

  const translateY = useSharedValue(SHEET_HIDDEN_OFFSET);
  const backdropOpacity = useSharedValue(0);

  const bottomWrapStyle = useMemo(
    () => ({ paddingBottom: Math.max(insets.bottom, vs(12)) }),
    [insets.bottom],
  );

  useEffect(
    () => () => {
      cancelAnimation(translateY);
      cancelAnimation(backdropOpacity);
    },
    [translateY, backdropOpacity],
  );

  const finishClose = useCallback((afterClose?: (() => void) | null) => {
    setVisible(false);
    isClosingRef.current = false;
    afterClose?.();
  }, []);

  const closeWithAnimation = useCallback(
    (afterClose?: (() => void) | null) => {
      if (isClosingRef.current) return;
      isClosingRef.current = true;
      cancelAnimation(translateY);
      cancelAnimation(backdropOpacity);

      backdropOpacity.value = withTiming(0, { duration: 180 });
      translateY.value = withTiming(
        SHEET_HIDDEN_OFFSET,
        { duration: 200, easing: Easing.in(Easing.ease) },
        finished => {
          if (finished) {
            runOnJS(finishClose)(afterClose);
          }
        },
      );
    },
    [backdropOpacity, finishClose, translateY],
  );

  useImperativeHandle(
    ref,
    () => ({
      show: (newConfig, onConfirm, onCancel) => {
        isClosingRef.current = false;
        confirmCbRef.current = onConfirm;
        cancelCbRef.current = onCancel ?? null;
        setConfig(newConfig);
        setVisible(true);

        cancelAnimation(translateY);
        cancelAnimation(backdropOpacity);
        translateY.value = SHEET_HIDDEN_OFFSET;
        backdropOpacity.value = 0;

        backdropOpacity.value = withTiming(1, { duration: 200 });
        translateY.value = withTiming(0, { duration: 240, easing: IOS_EASE_OUT });
      },
      hide: () => {
        closeWithAnimation(null);
      },
    }),
    [backdropOpacity, closeWithAnimation, translateY],
  );

  const handleConfirm = useCallback(() => {
    hapticFeedback.selection();
    const cb = confirmCbRef.current;
    confirmCbRef.current = null;
    cancelCbRef.current = null;
    closeWithAnimation(cb);
  }, [closeWithAnimation]);

  const handleCancel = useCallback(() => {
    hapticFeedback.light();
    const cb = cancelCbRef.current;
    confirmCbRef.current = null;
    cancelCbRef.current = null;
    closeWithAnimation(cb);
  }, [closeWithAnimation]);

  const animatedSheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const animatedBackdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  if (!visible || !config) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="none"
      onRequestClose={handleCancel}>
      <View style={styles.modalRoot}>
        <Animated.View style={[styles.backdrop, animatedBackdropStyle]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={handleCancel} />
        </Animated.View>

        <Animated.View style={[styles.sheetWrap, bottomWrapStyle, animatedSheetStyle]}>
          <BlurContainer
            intensity={75}
            tint={mode === 'dark' ? 'dark' : 'light'}
            style={styles.glassCard}>
            <View style={styles.glassInnerHighlight}>
              <View style={styles.handle} />
              <View style={styles.iconWrapper}>
                {config.icon ?? renderPermissionSvg(config.type, currentTheme.primary)}
              </View>

              <Text style={styles.title}>{config.title}</Text>
              <Text style={styles.description}>{config.description}</Text>

              <View style={styles.buttonContainer}>
                <Pressable
                  onPress={handleConfirm}
                  style={({ pressed }) => [
                    styles.confirmButton,
                    pressed && styles.confirmButtonPressed,
                  ]}>
                  <Text style={styles.confirmButtonText}>{config.confirmText || 'Cho phép'}</Text>
                </Pressable>

                <Pressable
                  onPress={handleCancel}
                  style={({ pressed }) => [
                    styles.cancelButton,
                    pressed && styles.cancelButtonPressed,
                  ]}>
                  <Text style={styles.cancelButtonText}>{config.cancelText || 'Để sau'}</Text>
                </Pressable>
              </View>
            </View>
          </BlurContainer>
        </Animated.View>
      </View>
    </Modal>
  );
});

PermissionModal.displayName = 'PermissionModal';

export default React.memo(PermissionModal);
