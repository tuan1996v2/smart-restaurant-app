import React, {
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  forwardRef,
} from 'react';
import { StyleSheet, View, Pressable, Text } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { GestureViewer, useGestureViewerState } from 'react-native-gesture-image-viewer';
import Animated, {
  cancelAnimation,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { runOnJS } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { s, vs, fs } from '@/theme/Responsive';
import { IconClose } from '@/assets/icon';

// ─── IMPERATIVE HANDLE TYPE ───────────────────────────────────
export interface SuperGalleryRef {
  open: (images: string[], initialIndex?: number) => void;
  close: () => void;
}

export interface SuperGalleryProps {
  maxZoomScale?: number;
  showCounter?: boolean;
  onClose?: () => void;
}

const CLOSE_HIT_SLOP = { top: 10, bottom: 10, left: 10, right: 10 };

// ─── SUB-COMPONENT (memo → không bao giờ re-render khi swipe) ─
const GalleryImage = memo(({ uri }: { uri: string }) => (
  <ExpoImage
    source={uri}
    style={StyleSheet.absoluteFill}
    contentFit="contain"
    cachePolicy="memory-disk"
    priority="high"
    recyclingKey={uri}
  />
));

// ─── COUNTER (tách riêng — chỉ nó re-render khi swipe) ───────
const GalleryCounter = memo(({ topInset }: { topInset: number }) => {
  const { currentIndex, totalCount } = useGestureViewerState();
  const counterStyle = useMemo(() => [styles.counter, { top: topInset + vs(14) }], [topInset]);

  if (totalCount <= 1) return null;
  return (
    <View style={counterStyle}>
      <Text style={styles.counterText}>
        {currentIndex + 1} / {totalCount}
      </Text>
    </View>
  );
});

// ─── INTERNAL STATE (chỉ dùng trong SuperGallery, parent KHÔNG biết) ─
interface InternalState {
  images: string[];
  initialIndex: number;
}

// ─── MAIN COMPONENT ──────────────────────────────────────────
const SuperGallery = forwardRef<SuperGalleryRef, SuperGalleryProps>(
  ({ maxZoomScale = 5, showCounter = true, onClose }, ref) => {
    const insets = useSafeAreaInsets();
    const [visible, setVisible] = useState(false);
    const dataRef = useRef<InternalState>({ images: [], initialIndex: 0 });
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;

    const opacity = useSharedValue(0);

    useEffect(
      () => () => {
        cancelAnimation(opacity);
      },
      [opacity],
    );

    const animatedContainerStyle = useAnimatedStyle(() => ({
      opacity: opacity.value,
    }));

    const finishClose = useCallback(() => {
      setVisible(false);
      onCloseRef.current?.();
    }, []);

    const handleDismiss = useCallback(() => {
      opacity.value = withTiming(0, { duration: 200 }, finished => {
        if (finished) {
          runOnJS(finishClose)();
        }
      });
    }, [opacity, finishClose]);

    useImperativeHandle(
      ref,
      () => ({
        open: (images: string[], initialIndex = 0) => {
          dataRef.current = { images, initialIndex };
          setVisible(true);
          opacity.value = withTiming(1, { duration: 200 });
        },
        close: handleDismiss,
      }),
      [opacity, handleDismiss],
    );

    const renderItem = useCallback((item: string) => <GalleryImage uri={item} />, []);

    const closeBtnStyle = useMemo(
      () => [styles.closeButton, { top: insets.top + vs(10) }],
      [insets.top],
    );

    // ── Không mount GestureViewer khi đóng → giải phóng bộ nhớ ──
    if (!visible) return null;

    const { images, initialIndex } = dataRef.current;

    return (
      <Animated.View style={[styles.container, animatedContainerStyle]}>
        <GestureViewer
          data={images}
          initialIndex={initialIndex}
          onDismiss={handleDismiss}
          renderItem={renderItem}
          backdropStyle={styles.backdrop}
          containerStyle={styles.viewerContainer}
          maxZoomScale={maxZoomScale}
          enablePinchZoom
          enableDoubleTapZoom
        />

        <Pressable
          style={closeBtnStyle}
          onPress={handleDismiss}
          hitSlop={CLOSE_HIT_SLOP}
          accessibilityRole="button"
          accessibilityLabel="Close gallery">
          <IconClose fill="#FFFFFF" width={s(20)} height={s(20)} />
        </Pressable>

        {showCounter && <GalleryCounter topInset={insets.top} />}
      </Animated.View>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    zIndex: 9999,
    elevation: 9999,
    backgroundColor: '#000000',
  },
  backdrop: {
    backgroundColor: '#000000',
  },
  viewerContainer: {
    backgroundColor: '#000000',
  },
  closeButton: {
    position: 'absolute',
    right: s(16),
    zIndex: 999,
    width: s(40),
    height: s(40),
    borderRadius: s(20),
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  counter: {
    position: 'absolute',
    left: s(20),
    zIndex: 999,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingVertical: vs(4),
    paddingHorizontal: s(12),
    borderRadius: s(12),
  },
  counterText: {
    color: '#FFFFFF',
    fontSize: fs(13),
    fontWeight: '600',
  },
});

export default memo(SuperGallery);
