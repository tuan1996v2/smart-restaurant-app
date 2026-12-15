/* eslint-disable react-native/no-unused-styles */
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  type LayoutChangeEvent,
  StyleProp,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { Carousel } from 'react-native-reanimated-carousel';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Extrapolation,
  interpolate,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { s, vs, fs } from '@/theme/Responsive';
import AppPress from '@/components/ui/appPress/AppPress';
import { useStyles } from '@/theme/useStyles';
import { AppTheme } from '@/theme/Colors';

const DOT_WIDTH_RANGE = [s(8), s(24), s(8)];
const DOT_OPACITY_RANGE = [0.35, 1, 0.35];

type SuperBannerStyles = ReturnType<typeof createStyles>;

// ─── TYPES ────────────────────────────────────────────────────
export interface BannerItem {
  id: string;
  imageUrl: string;
  title?: string;
  subtitle?: string;
}

export interface SuperBannerProps {
  data: BannerItem[];
  height?: number;
  loop?: boolean;
  autoplay?: boolean;
  autoplayInterval?: number;
  style?: StyleProp<ViewStyle>;
  onPressItem?: (item: BannerItem, index: number) => void;
}

// ─── PAGINATION DOT ───
const PaginationDot = memo(
  ({
    index,
    progressValue,
    styles,
  }: {
    index: number;
    progressValue: SharedValue<number>;
    styles: SuperBannerStyles;
  }) => {
    const animStyle = useAnimatedStyle(() => {
      const width = interpolate(
        progressValue.value,
        [index - 1, index, index + 1],
        DOT_WIDTH_RANGE,
        Extrapolation.CLAMP,
      );
      const opacity = interpolate(
        progressValue.value,
        [index - 1, index, index + 1],
        DOT_OPACITY_RANGE,
        Extrapolation.CLAMP,
      );
      return { width, opacity };
    });

    return <Animated.View style={[styles.dot, animStyle]} />;
  },
);

// ─── BANNER SLIDE ───
const BannerSlide = memo(
  ({
    item,
    index,
    styles,
    onPressItem,
  }: {
    item: BannerItem;
    index: number;
    styles: SuperBannerStyles;
    onPressItem?: (item: BannerItem, index: number) => void;
  }) => {
    const handlePress = useCallback(() => {
      onPressItem?.(item, index);
    }, [onPressItem, item, index]);

    return (
      <AppPress disableAnimation style={styles.slideContainer} onPress={handlePress}>
        <ExpoImage
          source={item.imageUrl}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          cachePolicy="memory-disk"
          decodeFormat="rgb"
          recyclingKey={item.imageUrl}
        />
        {Boolean(item.title) && (
          <View style={styles.overlayGradient}>
            <Text style={styles.slideTitle} numberOfLines={1}>
              {item.title}
            </Text>
            {Boolean(item.subtitle) && (
              <Text style={styles.slideSubtitle} numberOfLines={1}>
                {item.subtitle}
              </Text>
            )}
          </View>
        )}
      </AppPress>
    );
  },
);

// ─── MAIN COMPONENT ──────────────────────────────────────────
const SuperBanner = ({
  data,
  height,
  loop = true,
  autoplay = true,
  autoplayInterval = 3500,
  style,
  onPressItem,
}: SuperBannerProps) => {
  const { width: pageWidth } = useWindowDimensions();
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const itemWidth = measuredWidth > 0 ? measuredWidth : pageWidth - s(32);
  const resolvedHeight = height ?? Math.round(itemWidth / 2.2);

  const handleContainerLayout = useCallback((event: LayoutChangeEvent) => {
    const nextWidth = Math.round(event.nativeEvent.layout.width);
    if (nextWidth > 0) {
      setMeasuredWidth(prev => (prev === nextWidth ? prev : nextWidth));
    }
  }, []);

  const styles = useStyles(createStyles);
  const progressValue = useSharedValue(0);
  const scaleValue = useSharedValue(1);

  useEffect(
    () => () => {
      cancelAnimation(scaleValue);
    },
    [scaleValue],
  );

  const tapGesture = useMemo(
    () =>
      Gesture.Tap()
        .maxDuration(100000)
        .onBegin(() => {
          scaleValue.value = withTiming(0.96, { duration: 150 });
        })
        .onFinalize(() => {
          scaleValue.value = withSpring(1, { damping: 15, stiffness: 200 });
        }),
    [scaleValue],
  );

  const animatedScaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scaleValue.value }],
  }));

  const renderItem = useCallback(
    ({ item, index }: { item: BannerItem; index: number }) => (
      <BannerSlide item={item} index={index} styles={styles} onPressItem={onPressItem} />
    ),
    [styles, onPressItem],
  );

  const containerStyle = useMemo(
    () => [{ height: resolvedHeight + vs(24) }, style],
    [resolvedHeight, style],
  );
  const carouselStyle = useMemo(
    () => [styles.carousel, { width: itemWidth, height: resolvedHeight }],
    [styles.carousel, itemWidth, resolvedHeight],
  );
  const carouselLayout = useMemo(
    () => ({
      type: 'parallax' as const,
      scale: 0.9,
      offset: s(50),
    }),
    [],
  );

  return (
    <View style={containerStyle} onLayout={handleContainerLayout}>
      <GestureDetector gesture={tapGesture}>
        <Animated.View style={[styles.carouselWrapper, animatedScaleStyle]}>
          <Carousel
            loop={loop}
            itemSize={itemWidth}
            style={carouselStyle}
            autoplay={autoplay}
            autoplayInterval={autoplayInterval}
            data={data}
            progress={progressValue}
            layout={carouselLayout}
            renderItem={renderItem}
          />
        </Animated.View>
      </GestureDetector>

      <View style={styles.paginationContainer} pointerEvents="none">
        {data.map((item, index) => (
          <PaginationDot
            key={item.id}
            index={index}
            progressValue={progressValue}
            styles={styles}
          />
        ))}
      </View>
    </View>
  );
};

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    carouselWrapper: {
      flex: 1,
    },
    carousel: {
      alignSelf: 'center',
    },
    slideContainer: {
      flex: 1,
      borderRadius: s(16),
      overflow: 'hidden',
      backgroundColor: theme.inputBg,
    },
    overlayGradient: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      paddingHorizontal: s(16),
      paddingBottom: vs(14),
      paddingTop: vs(30),
      backgroundColor: 'transparent',
    },
    slideTitle: {
      color: theme.textInverted,
      fontSize: fs(16),
      fontWeight: '700',
      textShadowColor: 'rgba(0,0,0,0.5)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 4,
    },
    slideSubtitle: {
      color: 'rgba(255,255,255,0.85)',
      fontSize: fs(12),
      fontWeight: '500',
      marginTop: vs(2),
      textShadowColor: 'rgba(0,0,0,0.4)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 3,
    },
    paginationContainer: {
      flexDirection: 'row',
      position: 'absolute',
      bottom: 0,
      alignSelf: 'center',
      gap: s(6),
    },
    dot: {
      height: vs(6),
      borderRadius: s(3),
      backgroundColor: theme.primary,
    },
  });

export default memo(SuperBanner);
