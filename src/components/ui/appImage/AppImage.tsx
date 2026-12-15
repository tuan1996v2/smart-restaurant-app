import React, { useState, memo, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ImageSourcePropType,
  ActivityIndicator,
  StyleProp,
  ViewStyle,
  ImageResizeMode,
} from 'react-native';
import {
  Image as ExpoImage,
  type ImageContentFit,
  type ImageErrorEventData,
  type ImageLoadEventData,
  type ImageProps as ExpoImageProps,
  type ImageSource,
} from 'expo-image';
import AppSkeleton from '../skeleton/AppSkeleton';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useStyles } from '@/theme/useStyles';
import { createStyles } from './AppImage.style';

type AppImageSource = ImageSourcePropType | ImageSource | string;

export interface AppImageProps
  extends Omit<
    ExpoImageProps,
    'source' | 'style' | 'placeholder' | 'onLoad' | 'onError' | 'resizeMode'
  > {
  source?: AppImageSource;
  thumbnailSource?: AppImageSource;
  loadingSource?: AppImageSource;
  errorSource?: AppImageSource;
  errorText?: string;
  showIconLoading?: boolean;
  showSkeleton?: boolean;
  animationDuration?: number;
  resizeMode?: ImageResizeMode;
  style?: StyleProp<ViewStyle>;
  onLoad?: (event: ImageLoadEventData) => void;
  onError?: (event: ImageErrorEventData) => void;
}

const mapResizeModeToContentFit = (resizeMode?: ImageResizeMode): ImageContentFit => {
  switch (resizeMode) {
    case 'contain':
      return 'contain';
    case 'stretch':
      return 'fill';
    case 'center':
      return 'none';
    case 'cover':
    default:
      return 'cover';
  }
};

const toExpoSource = (source?: AppImageSource): ExpoImageProps['source'] => {
  if (!source) return undefined;
  if (typeof source === 'string' || typeof source === 'number') return source;
  if (Array.isArray(source)) {
    const first = source[0];
    return first?.uri ? { uri: first.uri } : undefined;
  }
  return source as ImageSource;
};

const getStableSourceKey = (source?: AppImageSource): string | number | undefined => {
  if (!source) return undefined;
  if (typeof source === 'string' || typeof source === 'number') return source;
  if (Array.isArray(source)) {
    const first = source[0];
    return typeof first === 'object' && first && 'uri' in first ? first.uri : undefined;
  }
  if (typeof source === 'object' && 'uri' in source) {
    return source.uri;
  }
  return undefined;
};

type AppImageFastProps = Omit<
  AppImageProps,
  'loadingSource' | 'errorSource' | 'errorText' | 'showIconLoading' | 'showSkeleton'
>;

const AppImageFast: React.FC<AppImageFastProps> = ({
  source,
  thumbnailSource,
  style,
  animationDuration = 300,
  resizeMode = 'cover',
  contentFit,
  cachePolicy = 'memory-disk',
  recyclingKey,
  onLoad,
  onError,
  ...rest
}) => {
  const sourceKey = getStableSourceKey(source);
  const resolvedContentFit = contentFit ?? mapResizeModeToContentFit(resizeMode);
  const finalSource = toExpoSource(source);
  const resolvedThumbnailSource = toExpoSource(thumbnailSource);
  const resolvedRecyclingKey =
    recyclingKey ?? (sourceKey !== undefined ? String(sourceKey) : undefined);

  return (
    <ExpoImage
      {...rest}
      source={finalSource}
      placeholder={resolvedThumbnailSource}
      placeholderContentFit={resolvedContentFit}
      style={style as ExpoImageProps['style']}
      contentFit={resolvedContentFit}
      cachePolicy={cachePolicy}
      transition={animationDuration}
      recyclingKey={resolvedRecyclingKey}
      onLoad={onLoad}
      onError={onError}
    />
  );
};

const AppImageRich: React.FC<AppImageProps> = ({
  source,
  thumbnailSource,
  loadingSource,
  errorSource,
  errorText = 'Ảnh bị lỗi',
  style,
  showIconLoading,
  showSkeleton = true,
  animationDuration = 300,
  resizeMode = 'cover',
  contentFit,
  cachePolicy = 'memory-disk',
  recyclingKey,
  onLoad,
  onError,
  ...rest
}) => {
  const styles = useStyles(createStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];

  const sourceKey = getStableSourceKey(source);
  const [loadedKey, setLoadedKey] = useState<string | number | undefined>(undefined);
  const [errorKey, setErrorKey] = useState<string | number | undefined>(undefined);

  const isLoaded = sourceKey !== undefined && loadedKey === sourceKey;
  const isError = sourceKey !== undefined && errorKey === sourceKey;

  const resolvedContentFit = contentFit ?? mapResizeModeToContentFit(resizeMode);

  const finalSource = useMemo(
    () => toExpoSource(isError && errorSource ? errorSource : source),
    [source, isError, errorSource],
  );
  const resolvedLoadingSource = useMemo(() => toExpoSource(loadingSource), [loadingSource]);
  const resolvedThumbnailSource = useMemo(() => toExpoSource(thumbnailSource), [thumbnailSource]);

  // Chỉ cần overlay JS (spinner / loadingSource / skeleton) khi không dùng native placeholder
  const needsJsOverlay =
    Boolean(showIconLoading) ||
    Boolean(resolvedLoadingSource) ||
    (!resolvedThumbnailSource && showSkeleton);

  const handleLoad = useCallback(
    (e: ImageLoadEventData) => {
      if (needsJsOverlay) {
        setLoadedKey(sourceKey);
      }
      onLoad?.(e);
    },
    [needsJsOverlay, sourceKey, onLoad],
  );

  const handleError = useCallback(
    (e: ImageErrorEventData) => {
      setErrorKey(sourceKey);
      if (needsJsOverlay) {
        setLoadedKey(sourceKey);
      }
      onError?.(e);
    },
    [needsJsOverlay, sourceKey, onError],
  );

  const resolvedRecyclingKey =
    recyclingKey ?? (sourceKey !== undefined ? String(sourceKey) : undefined);

  return (
    <View style={[styles.container, style]}>
      {needsJsOverlay && !isLoaded && !isError && (
        <View style={styles.absoluteFull} pointerEvents="none">
          {showIconLoading ? (
            <ActivityIndicator color={theme.primary} style={styles.absoluteFull} />
          ) : resolvedLoadingSource ? (
            <ExpoImage
              source={resolvedLoadingSource}
              style={styles.absoluteFull}
              contentFit="none"
            />
          ) : (
            <AppSkeleton width="100%" height="100%" />
          )}
        </View>
      )}

      <ExpoImage
        {...rest}
        source={finalSource}
        placeholder={resolvedThumbnailSource}
        placeholderContentFit={resolvedContentFit}
        style={styles.absoluteFull}
        contentFit={resolvedContentFit}
        cachePolicy={cachePolicy}
        transition={animationDuration}
        recyclingKey={resolvedRecyclingKey}
        onLoad={handleLoad}
        onError={handleError}
      />

      {isError && !errorSource && (
        <View style={[styles.absoluteFull, styles.errorContainer]}>
          <Text style={styles.errorText}>{errorText}</Text>
        </View>
      )}
    </View>
  );
};

const AppImage: React.FC<AppImageProps> = ({
  showSkeleton,
  showIconLoading,
  loadingSource,
  errorSource,
  errorText,
  ...fastProps
}) => {
  // Fast-path tự động: dùng thẳng 1 ExpoImage khi tắt skeleton HOẶC đã có thumbnailSource (native placeholder)
  if (
    (showSkeleton === false || Boolean(fastProps.thumbnailSource)) &&
    !showIconLoading &&
    !loadingSource &&
    !errorSource
  ) {
    return <AppImageFast {...fastProps} />;
  }

  return (
    <AppImageRich
      {...fastProps}
      showSkeleton={showSkeleton}
      showIconLoading={showIconLoading}
      loadingSource={loadingSource}
      errorSource={errorSource}
      errorText={errorText}
    />
  );
};

export default memo(AppImage);
