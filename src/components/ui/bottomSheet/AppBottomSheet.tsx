import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { vs } from '@/theme/Responsive';
import { useStyles } from '@/theme/useStyles';
import { hapticFeedback } from '@/utils/haptics';
import { createBottomSheetStyles } from './AppBottomSheet.styles';

export interface AppBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  /** Giá trị <= 1 hiểu là tỉ lệ chiều cao màn hình (vd: [0.45, 0.85]); > 1 hiểu là dp */
  snapPoints?: number[];
  initialSnapIndex?: number;
  dismissOnBackdropPress?: boolean;
  enablePanDownToClose?: boolean;
  scrollable?: boolean;
  headerRight?: React.ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

const DEFAULT_SNAP_POINTS = [0.82];
const SPRING_CONFIG = { damping: 24, stiffness: 260, mass: 0.8 };

const resolveSnapHeights = (points: number[], screenHeight: number): number[] => {
  const maxAllowed = Math.max(screenHeight * 0.92, 240);
  const heights = points
    .map(p => (p <= 1 ? screenHeight * p : p))
    .map(h => Math.min(Math.max(h, 180), maxAllowed));
  return Array.from(new Set(heights)).sort((a, b) => a - b);
};

/**
 * Shared 120 FPS Bottom Sheet powered by Gesture Handler + Reanimated 4.
 * Supports multi-snap points, backdrop tap-to-dismiss, pan-down-to-close, and Android Back.
 */
const AppBottomSheet: React.FC<AppBottomSheetProps> = memo(
  ({
    visible,
    onClose,
    title,
    subtitle,
    snapPoints = DEFAULT_SNAP_POINTS,
    initialSnapIndex = 0,
    dismissOnBackdropPress = true,
    enablePanDownToClose = true,
    scrollable = true,
    headerRight,
    contentStyle,
    children,
  }) => {
    const styles = useStyles(createBottomSheetStyles);
    const insets = useSafeAreaInsets();
    const { height: screenHeight } = useWindowDimensions();

    const [isMounted, setIsMounted] = useState(visible);

    const resolvedHeights = useMemo(
      () => resolveSnapHeights(snapPoints.length ? snapPoints : DEFAULT_SNAP_POINTS, screenHeight),
      [snapPoints, screenHeight],
    );

    const maxSheetHeight = resolvedHeights[resolvedHeights.length - 1] || screenHeight * 0.7;
    const safeInitialIdx = Math.min(
      Math.max(initialSnapIndex, 0),
      Math.max(resolvedHeights.length - 1, 0),
    );
    const initialHeight = resolvedHeights[safeInitialIdx] || maxSheetHeight;

    // translateY = 0 nghĩa là mở hết maxSheetHeight; mở 1 phần nghĩa là translateY = maxSheetHeight - h
    const snapTranslateYs = useMemo(
      () => resolvedHeights.map(h => maxSheetHeight - h),
      [resolvedHeights, maxSheetHeight],
    );
    const initialTranslateY = maxSheetHeight - initialHeight;

    const translateY = useSharedValue(maxSheetHeight);
    const startY = useSharedValue(0);
    const backdropOpacity = useSharedValue(0);
    const wasVisibleRef = useRef(false);
    const activeSnapIndexRef = useRef(safeInitialIdx);

    const finishClose = useCallback(() => {
      setIsMounted(false);
    }, []);

    const triggerHapticSnap = useCallback(() => {
      hapticFeedback.selection();
    }, []);

    useEffect(() => {
      if (visible) {
        if (!wasVisibleRef.current) {
          wasVisibleRef.current = true;
          activeSnapIndexRef.current = safeInitialIdx;
          setIsMounted(true);
          translateY.value = maxSheetHeight;
          backdropOpacity.value = 0;
          translateY.value = withSpring(initialTranslateY, SPRING_CONFIG);
          backdropOpacity.value = withTiming(0.48, { duration: 220 });
        } else {
          const targetY = snapTranslateYs[activeSnapIndexRef.current] ?? initialTranslateY;
          translateY.value = withSpring(targetY, SPRING_CONFIG);
        }
      } else if (wasVisibleRef.current || isMounted) {
        wasVisibleRef.current = false;
        backdropOpacity.value = withTiming(0, { duration: 180 });
        translateY.value = withTiming(maxSheetHeight, { duration: 200 }, finished => {
          if (finished) {
            runOnJS(finishClose)();
          }
        });
      }
    }, [
      visible,
      isMounted,
      maxSheetHeight,
      initialTranslateY,
      safeInitialIdx,
      snapTranslateYs,
      translateY,
      backdropOpacity,
      finishClose,
    ]);

    useEffect(
      () => () => {
        cancelAnimation(translateY);
        cancelAnimation(backdropOpacity);
      },
      [translateY, backdropOpacity],
    );

    const handleRequestClose = useCallback(() => {
      hapticFeedback.light();
      onClose();
    }, [onClose]);

    const panGesture = useMemo(() => {
      const highestSnapY = snapTranslateYs[snapTranslateYs.length - 1] ?? 0; // smaller Y = taller
      const lowestSnapY = snapTranslateYs[0] ?? 0; // larger Y = shorter
      const closeThreshold = lowestSnapY + (maxSheetHeight - lowestSnapY) * 0.42;

      return Gesture.Pan()
        .onStart(() => {
          'worklet';
          startY.value = translateY.value;
        })
        .onUpdate(e => {
          'worklet';
          const rawNext = startY.value + e.translationY;
          if (rawNext < highestSnapY) {
            // Elastic resistance when pulling past top snap point
            translateY.value = highestSnapY + (rawNext - highestSnapY) * 0.2;
          } else {
            translateY.value = Math.min(rawNext, maxSheetHeight);
          }
          const progress = 1 - Math.max(0, translateY.value) / Math.max(maxSheetHeight, 1);
          backdropOpacity.value = Math.max(0, Math.min(0.48, progress * 0.48));
        })
        .onEnd(e => {
          'worklet';
          const projected = translateY.value + e.velocityY * 0.14;

          if (enablePanDownToClose && (projected > closeThreshold || e.velocityY > 750)) {
            backdropOpacity.value = withTiming(0, { duration: 180 });
            translateY.value = withTiming(maxSheetHeight, { duration: 200 }, finished => {
              if (finished) {
                runOnJS(handleRequestClose)();
              }
            });
            return;
          }

          let targetY = snapTranslateYs[0] ?? 0;
          let minDist = Math.abs(projected - targetY);
          for (let i = 1; i < snapTranslateYs.length; i++) {
            const candidate = snapTranslateYs[i];
            const dist = Math.abs(projected - candidate);
            if (dist < minDist) {
              minDist = dist;
              targetY = candidate;
            }
          }

          translateY.value = withSpring(targetY, SPRING_CONFIG);
          backdropOpacity.value = withTiming(0.48, { duration: 180 });
          runOnJS(triggerHapticSnap)();
        });
    }, [
      snapTranslateYs,
      maxSheetHeight,
      enablePanDownToClose,
      startY,
      translateY,
      backdropOpacity,
      handleRequestClose,
      triggerHapticSnap,
    ]);

    const backdropAnimatedStyle = useAnimatedStyle(() => ({
      opacity: backdropOpacity.value,
    }));

    const sheetAnimatedStyle = useAnimatedStyle(() => ({
      transform: [{ translateY: translateY.value }],
    }));

    const sheetSizeStyle = useMemo<ViewStyle>(
      () => ({
        height: maxSheetHeight,
        paddingBottom: Math.max(insets.bottom, vs(10)),
      }),
      [maxSheetHeight, insets.bottom],
    );

    const resolvedScrollContentStyle = useMemo<StyleProp<ViewStyle>>(
      () => [styles.scrollContentContainer, contentStyle],
      [contentStyle, styles.scrollContentContainer],
    );

    if (!isMounted) {
      return null;
    }

    return (
      <Modal
        visible={isMounted}
        transparent
        statusBarTranslucent
        animationType="none"
        onRequestClose={handleRequestClose}>
        <GestureHandlerRootView style={styles.modalRoot}>
          <Animated.View style={[styles.backdrop, backdropAnimatedStyle]}>
            <Pressable
              style={styles.backdropPressable}
              onPress={dismissOnBackdropPress ? handleRequestClose : undefined}
            />
          </Animated.View>

          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.keyboardAvoid}
            pointerEvents="box-none">
            <Animated.View style={[styles.sheetContainer, sheetSizeStyle, sheetAnimatedStyle]}>
              <GestureDetector gesture={panGesture}>
                <View style={styles.dragHeader}>
                  <View style={styles.grabber} />
                  {(title || subtitle || headerRight) && (
                    <View style={styles.headerRow}>
                      <View style={styles.headerTitleGroup}>
                        {Boolean(title) && <Text style={styles.title}>{title}</Text>}
                        {Boolean(subtitle) && <Text style={styles.subtitle}>{subtitle}</Text>}
                      </View>
                      {headerRight}
                      <Pressable
                        onPress={handleRequestClose}
                        style={styles.closeBtn}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel="Close bottom sheet">
                        <Text style={styles.closeBtnText}>✕</Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              </GestureDetector>

              {Boolean(title || subtitle || headerRight) && <View style={styles.headerDivider} />}

              {scrollable ? (
                <ScrollView
                  style={styles.content}
                  contentContainerStyle={resolvedScrollContentStyle}
                  keyboardShouldPersistTaps="handled"
                  nestedScrollEnabled
                  showsVerticalScrollIndicator>
                  {children}
                </ScrollView>
              ) : (
                <View style={[styles.content, contentStyle]}>{children}</View>
              )}
            </Animated.View>
          </KeyboardAvoidingView>
        </GestureHandlerRootView>
      </Modal>
    );
  },
);

AppBottomSheet.displayName = 'AppBottomSheet';

export default AppBottomSheet;
