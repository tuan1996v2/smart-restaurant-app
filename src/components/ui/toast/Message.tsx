import React, { forwardRef, useEffect, useImperativeHandle, memo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withDelay,
  cancelAnimation,
  withSpring,
} from 'react-native-reanimated';
import { s, ms, vs, fs } from '@/theme/Responsive';
import { useThemeStore } from '@/store/useThemeStore';
import { toastManager, type ToastType } from './ToastManager';
import { runOnJS } from 'react-native-worklets';

const triggerNotifyFinished = () => {
  toastManager.notifyFinished();
};

export interface MessageRef {
  animate: (
    item: {
      message: string;
      type: ToastType;
      duration: number;
    },
    notifyQueue?: boolean,
  ) => void;
  clear: () => void;
}

interface MessageProps {
  isBottom?: boolean;
}

const getToastPalette = (type: ToastType, isDark: boolean) => {
  if (type === 'error') {
    return {
      bg: isDark ? '#7F1D1D' : '#FEF2F2',
      border: '#EF4444',
      text: isDark ? '#FEE2E2' : '#991B1B',
      icon: '✕',
    };
  }
  if (type === 'warning') {
    return {
      bg: isDark ? '#78350F' : '#FFFBEB',
      border: '#F59E0B',
      text: isDark ? '#FEF3C7' : '#92400E',
      icon: '!',
    };
  }
  return {
    bg: isDark ? '#064E3B' : '#ECFDF5',
    border: '#10B981',
    text: isDark ? '#D1FAE5' : '#065F46',
    icon: '✓',
  };
};

const Message = memo(
  forwardRef<MessageRef, MessageProps>(({ isBottom }, ref) => {
    const mode = useThemeStore(state => state.mode);
    const isDark = mode === 'dark';

    const [content, setContent] = useState<{ message: string; type: ToastType }>({
      message: '',
      type: 'success',
    });

    const pendingNotifyRef = useRef(false);
    const opacity = useSharedValue(0);
    const translateY = useSharedValue(isBottom ? 20 : -20);
    const scale = useSharedValue(1);

    useEffect(
      () => () => {
        cancelAnimation(opacity);
        cancelAnimation(translateY);
        cancelAnimation(scale);
        pendingNotifyRef.current = false;
      },
      [opacity, translateY, scale],
    );

    useImperativeHandle(
      ref,
      () => ({
        clear: () => {
          cancelAnimation(opacity);
          cancelAnimation(translateY);
          cancelAnimation(scale);
          pendingNotifyRef.current = false;
          opacity.value = 0;
          translateY.value = isBottom ? 20 : -20;
          scale.value = 1;
        },
        animate: (item, notifyQueue = true) => {
          // Nếu đang có toast từ queue chạy mà bị ngắt (ví dụ ChatToast đè lên),
          // giải phóng cờ isShowing để tránh deadlock hàng đợi ToastManager.
          if (pendingNotifyRef.current && !notifyQueue) {
            pendingNotifyRef.current = false;
            triggerNotifyFinished();
          }

          cancelAnimation(opacity);
          cancelAnimation(translateY);
          cancelAnimation(scale);

          pendingNotifyRef.current = notifyQueue;
          setContent({ message: item.message, type: item.type });

          const duration = item.duration;

          scale.value = withSequence(
            withTiming(1.04, { duration: 100 }),
            withTiming(1, { duration: 100 }),
          );

          const onEnd = (finished?: boolean) => {
            'worklet';
            if (finished && notifyQueue) {
              runOnJS(triggerNotifyFinished)();
            }
          };

          if (opacity.value >= 0.2) {
            translateY.value = withSequence(
              withTiming(isBottom ? 6 : -6, { duration: 80 }),
              withSpring(0, { damping: 12, stiffness: 100 }),
              withDelay(duration, withTiming(isBottom ? 20 : -20, { duration: 250 })),
            );

            opacity.value = withSequence(
              withTiming(1, { duration: 80 }),
              withDelay(duration, withTiming(0, { duration: 250 }, onEnd)),
            );
          } else {
            opacity.value = 0;
            translateY.value = isBottom ? 20 : -20;

            opacity.value = withSequence(
              withTiming(1, { duration: 250 }),
              withDelay(duration, withTiming(0, { duration: 250 }, onEnd)),
            );

            translateY.value = withSequence(
              withSpring(0, { damping: 12, stiffness: 100 }),
              withDelay(duration, withTiming(isBottom ? 20 : -20, { duration: 250 })),
            );
          }
        },
      }),
      [isBottom, opacity, translateY, scale],
    );

    const toastAnimatedStyle = useAnimatedStyle(() => ({
      opacity: opacity.value,
      transform: [{ translateY: translateY.value }, { scale: scale.value }],
    }));

    const palette = getToastPalette(content.type, isDark);

    return (
      <Animated.View
        style={[
          styles.toast,
          { backgroundColor: palette.bg, borderColor: palette.border },
          toastAnimatedStyle,
        ]}
        pointerEvents="none">
        <View style={[styles.indicator, { backgroundColor: palette.border }]}>
          <Text style={styles.indicatorText}>{palette.icon}</Text>
        </View>
        <Text style={[styles.text, { color: palette.text }]} numberOfLines={3}>
          {content.message}
        </Text>
      </Animated.View>
    );
  }),
);

const styles = StyleSheet.create({
  toast: {
    marginHorizontal: s(16),
    paddingVertical: vs(12),
    paddingHorizontal: s(14),
    borderRadius: ms(16),
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  indicator: {
    width: ms(24),
    height: ms(24),
    borderRadius: ms(12),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: s(10),
  },
  indicatorText: {
    color: '#FFF',
    fontSize: fs(12),
    fontWeight: '900',
    textAlign: 'center',
    includeFontPadding: false,
  },
  text: {
    flex: 1,
    fontSize: fs(14),
    fontWeight: '600',
    includeFontPadding: false,
  },
});

export default Message;
