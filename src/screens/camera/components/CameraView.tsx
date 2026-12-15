import React, { forwardRef, useCallback, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { CameraView as ExpoCameraView, type CameraViewProps } from 'expo-camera';
import Svg, { Line, Rect } from 'react-native-svg';
import { s } from '@/theme/Responsive';

interface Props extends CameraViewProps {
  showGrid?: boolean;
  onDoubleTap?: () => void;
  onZoomChange?: (zoom: number) => void;
}

const FOCUS_SIZE = s(64);
const HALF_FOCUS = FOCUS_SIZE / 2;

export const CameraView = forwardRef<ExpoCameraView, Props>(function CameraView(
  { showGrid = false, onDoubleTap, onZoomChange, zoom = 0, ...cameraProps },
  ref,
) {
  const focusX = useSharedValue(0);
  const focusY = useSharedValue(0);
  const focusScale = useSharedValue(1);
  const focusOpacity = useSharedValue(0);

  const currentZoom = useSharedValue(zoom);
  const pinchStartZoom = useSharedValue(zoom);

  useEffect(() => {
    currentZoom.value = zoom;
  }, [zoom, currentZoom]);

  const showFocusIndicator = useCallback(
    (x: number, y: number) => {
      'worklet';
      focusX.value = x;
      focusY.value = y;
      focusScale.value = 1.45;
      focusOpacity.value = 1;

      focusScale.value = withSpring(1, { damping: 16, stiffness: 220 });
      focusOpacity.value = withDelay(1500, withTiming(0, { duration: 400 }));
    },
    [focusX, focusY, focusScale, focusOpacity],
  );

  const handleDoubleTap = useCallback(() => {
    onDoubleTap?.();
  }, [onDoubleTap]);

  const handleZoomUpdate = useCallback(
    (nextZoom: number) => {
      onZoomChange?.(nextZoom);
    },
    [onZoomChange],
  );

  const singleTapGesture = Gesture.Tap()
    .maxDuration(250)
    .onEnd(event => {
      showFocusIndicator(event.x, event.y);
    });

  const doubleTapGesture = Gesture.Tap()
    .numberOfTaps(2)
    .maxDuration(250)
    .onEnd(() => {
      if (onDoubleTap) {
        runOnJS(handleDoubleTap)();
      }
    });

  const pinchGesture = Gesture.Pinch()
    .onStart(() => {
      pinchStartZoom.value = currentZoom.value;
    })
    .onUpdate(event => {
      if (!onZoomChange) return;
      const delta = (event.scale - 1) * 0.45;
      const clamped = Math.min(1, Math.max(0, pinchStartZoom.value + delta));
      const rounded = Math.round(clamped * 100) / 100;
      runOnJS(handleZoomUpdate)(rounded);
    });

  const composedGesture = Gesture.Simultaneous(
    pinchGesture,
    Gesture.Exclusive(doubleTapGesture, singleTapGesture),
  );

  const focusIndicatorStyle = useAnimatedStyle(() => ({
    position: 'absolute',
    left: focusX.value - HALF_FOCUS,
    top: focusY.value - HALF_FOCUS,
    opacity: focusOpacity.value,
    transform: [{ scale: focusScale.value }],
  }));

  return (
    <GestureDetector gesture={composedGesture}>
      <View style={styles.container}>
        <ExpoCameraView {...cameraProps} zoom={zoom} ref={ref} style={styles.camera} />

        {/* Rule of Thirds Grid */}
        {showGrid && (
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <View style={[styles.gridLineV, styles.gridV1]} />
            <View style={[styles.gridLineV, styles.gridV2]} />
            <View style={[styles.gridLineH, styles.gridH1]} />
            <View style={[styles.gridLineH, styles.gridH2]} />
          </View>
        )}

        {/* Tap Focus Reticle */}
        <Animated.View style={focusIndicatorStyle} pointerEvents="none">
          <Svg width={FOCUS_SIZE} height={FOCUS_SIZE} viewBox="0 0 60 60">
            <Rect
              x="2"
              y="2"
              width="56"
              height="56"
              rx="6"
              stroke="#FFD60A"
              strokeWidth="1.8"
              fill="transparent"
            />
            <Line x1="30" y1="2" x2="30" y2="10" stroke="#FFD60A" strokeWidth="1.8" />
            <Line x1="30" y1="50" x2="30" y2="58" stroke="#FFD60A" strokeWidth="1.8" />
            <Line x1="2" y1="30" x2="10" y2="30" stroke="#FFD60A" strokeWidth="1.8" />
            <Line x1="50" y1="30" x2="58" y2="30" stroke="#FFD60A" strokeWidth="1.8" />
          </Svg>
        </Animated.View>
      </View>
    </GestureDetector>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: s(24),
  },
  camera: {
    flex: 1,
  },
  gridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
  },
  gridV1: {
    left: '33.33%',
  },
  gridV2: {
    left: '66.66%',
  },
  gridLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
  },
  gridH1: {
    top: '33.33%',
  },
  gridH2: {
    top: '66.66%',
  },
});
