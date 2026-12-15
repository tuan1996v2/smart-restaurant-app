import React, { memo, useState, useCallback, useEffect, useMemo } from 'react';
import { IS_DEV } from '@/env';
import { TextInput, View, Text, Pressable, type TextInputProps } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  useFrameCallback,
  runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useStyles } from '@/theme/useStyles';
import { createStyles } from './FpsHUD.styles';
import { useNavigationStore } from '@/store/useNavigationStore';
import { useOverlayVisibility } from '@/store/useDevOverlayStore';
import { useAlertStore } from '@/components/ui/alert/useAlertStore';
import { copyToClipboard } from '@/libs/requests-inspector';

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

// Tách ExpandedPanel để chỉ subscribe navigation metrics khi user bấm mở rộng
const FpsHUDExpandedPanel: React.FC<{
  styles: ReturnType<typeof createStyles>;
  jankProps: Partial<TextInputProps>;
}> = memo(({ styles, jankProps }) => {
  const currentScreen = useNavigationStore(state => state.currentScreen);
  const ttfdTime = useNavigationStore(state => state.ttfdTime);
  const ttiTime = useNavigationStore(state => state.ttiTime);
  const jsStartupTime = useNavigationStore(state => state.jsStartupTime);
  const showToast = useAlertStore(state => state.showToast);

  const screenFullName = currentScreen ? String(currentScreen) : 'HomeScreen';

  const handleCopyScreenName = useCallback(async () => {
    if (await copyToClipboard(screenFullName)) {
      showToast(`Đã copy: "${screenFullName}"`, 'success');
    }
  }, [screenFullName, showToast]);

  return (
    <View style={styles.expandedRow}>
      <Pressable onPress={handleCopyScreenName} style={styles.screenNameButton} hitSlop={4}>
        <Text style={styles.screenLabel}>Screen:</Text>
        <Text style={styles.screenNameText}>{screenFullName}</Text>
        <Text style={styles.copyBadge}>COPY</Text>
      </Pressable>

      <View style={styles.metricsRow}>
        <View style={styles.metricChip}>
          <Text style={styles.metricText}>TTFD {ttfdTime}ms</Text>
        </View>
        <View style={styles.metricChip}>
          <Text style={styles.metricText}>TTI {ttiTime}ms</Text>
        </View>
        <View style={styles.metricChip}>
          <Text style={styles.metricText}>Boot {jsStartupTime}ms</Text>
        </View>
      </View>

      <View style={styles.jankRow}>
        <Text style={styles.screenLabel}>Jank:</Text>
        <AnimatedTextInput
          underlineColorAndroid="transparent"
          editable={false}
          style={styles.jankInput}
          animatedProps={jankProps}
        />
      </View>
    </View>
  );
});

const FpsHUDInner: React.FC = () => {
  const styles = useStyles(createStyles);
  const transitionTime = useNavigationStore(state => state.transitionTime);

  const [isExpanded, setIsExpanded] = useState(false);

  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);

  // UI thread FPS + Jank tracking (100% on UI thread)
  const frameCount = useSharedValue(0);
  const jankCount = useSharedValue(0);
  const worstFrameMs = useSharedValue(0);
  const maxObservedFps = useSharedValue(60);
  const lastTimestamp = useSharedValue(0);
  const uiFpsString = useSharedValue('UI 60');
  const jsFpsString = useSharedValue('JS 60');
  const jankString = useSharedValue('0 drop (16ms)');
  const fpsColor = useSharedValue('#10B981');

  const toggleExpanded = useCallback(() => {
    setIsExpanded(prev => !prev);
  }, []);

  // JS Thread FPS sampler (writes directly to SharedValue -> 0 React re-renders)
  useEffect(() => {
    let isMounted = true;
    let rafId = 0;
    let jsFrames = 0;
    let windowStart = performance.now();

    const tick = (now: number) => {
      if (!isMounted) {
        return;
      }
      jsFrames += 1;
      const elapsed = now - windowStart;
      if (elapsed >= 500) {
        const jsFps = Math.min(120, Math.round((jsFrames * 1000) / elapsed));
        jsFpsString.value = `JS ${jsFps}`;
        jsFrames = 0;
        windowStart = now;
      }
      if (isMounted) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      isMounted = false;
      cancelAnimationFrame(rafId);
    };
  }, [jsFpsString]);

  const composedGesture = useMemo(() => {
    const panGesture = Gesture.Pan()
      .onStart(() => {
        'worklet';
        startX.value = translateX.value;
        startY.value = translateY.value;
      })
      .onUpdate(event => {
        'worklet';
        translateX.value = startX.value + event.translationX;
        translateY.value = startY.value + event.translationY;
      });

    const tapGesture = Gesture.Tap().onEnd(() => {
      'worklet';
      runOnJS(toggleExpanded)();
    });

    return Gesture.Exclusive(panGesture, tapGesture);
  }, [startX, startY, translateX, translateY, toggleExpanded]);

  useFrameCallback(frameInfo => {
    'worklet';
    if (!frameInfo.timestamp) {
      return;
    }

    if (lastTimestamp.value === 0) {
      lastTimestamp.value = frameInfo.timestamp;
      return;
    }

    frameCount.value += 1;
    const frameDelta = frameInfo.timeSincePreviousFrame ?? 0;
    if (frameDelta > 20) {
      jankCount.value += 1;
    }
    if (frameDelta > worstFrameMs.value) {
      worstFrameMs.value = frameDelta;
    }

    const elapsed = frameInfo.timestamp - lastTimestamp.value;
    if (elapsed >= 500) {
      const currentFps = Math.min(120, Math.round((frameCount.value * 1000) / elapsed));
      if (currentFps > maxObservedFps.value) {
        maxObservedFps.value = currentFps;
      }
      const targetFps = maxObservedFps.value > 75 ? 120 : 60;

      uiFpsString.value = `UI ${currentFps}`;
      jankString.value = `${jankCount.value} drop (${Math.round(worstFrameMs.value)}ms)`;

      if (currentFps >= targetFps * 0.9) {
        fpsColor.value = '#10B981';
      } else if (currentFps >= targetFps * 0.65) {
        fpsColor.value = '#F59E0B';
      } else {
        fpsColor.value = '#EF4444';
      }

      frameCount.value = 0;
      jankCount.value = 0;
      worstFrameMs.value = 0;
      lastTimestamp.value = frameInfo.timestamp;
    }
  });

  const animatedContainerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }, { translateY: translateY.value }],
  }));

  const animatedDotStyle = useAnimatedStyle(() => ({
    backgroundColor: fpsColor.value,
  }));

  const uiFpsProps = useAnimatedProps(
    () =>
      ({
        text: uiFpsString.value,
        defaultValue: uiFpsString.value,
      } as unknown as TextInputProps),
  );

  const jsFpsProps = useAnimatedProps(
    () =>
      ({
        text: jsFpsString.value,
        defaultValue: jsFpsString.value,
      } as unknown as TextInputProps),
  );

  const jankProps = useAnimatedProps(
    () =>
      ({
        text: jankString.value,
        defaultValue: jankString.value,
      } as unknown as TextInputProps),
  );

  return (
    <Animated.View style={[styles.container, animatedContainerStyle]}>
      <GestureDetector gesture={composedGesture}>
        <Animated.View style={styles.widgetCard}>
          <View style={styles.topRow}>
            <Animated.View style={[styles.dot, animatedDotStyle]} />
            <AnimatedTextInput
              underlineColorAndroid="transparent"
              editable={false}
              style={styles.fpsInput}
              animatedProps={uiFpsProps}
            />

            <View style={styles.divider} />

            <AnimatedTextInput
              underlineColorAndroid="transparent"
              editable={false}
              style={styles.jsFpsInput}
              animatedProps={jsFpsProps}
            />

            <View style={styles.divider} />

            <View style={styles.speedBadge}>
              <Text
                style={[
                  styles.speedText,
                  transitionTime > 500 ? styles.colorSlow : styles.colorFast,
                ]}>
                {transitionTime > 0 ? `${transitionTime}ms` : 'Ready'}
              </Text>
            </View>

            <Text style={styles.toggleHint}>{isExpanded ? '-' : '+'}</Text>
          </View>

          {isExpanded && <FpsHUDExpandedPanel styles={styles} jankProps={jankProps} />}
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
};

export const FpsHUD: React.FC = memo(() => {
  const isVisible = useOverlayVisibility('fpsHud');
  if ((!__DEV__ && !IS_DEV) || !isVisible) {
    return null;
  }

  return <FpsHUDInner />;
});

export default FpsHUD;
