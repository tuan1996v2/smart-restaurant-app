import React, { memo, useCallback, useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import AppImage from '@/components/ui/appImage/AppImage';
import AppText from '@/components/ui/appText/AppText';
import { useStyles } from '@/theme/useStyles';
import { createDishThumbnailStyles } from './DishThumbnail.styles';

interface DishThumbnailProps {
  imageUrl?: string | null;
  fallbackLabel: string;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

const DishThumbnail: React.FC<DishThumbnailProps> = ({
  imageUrl,
  fallbackLabel,
  compact = false,
  style,
}) => {
  const styles = useStyles(createDishThumbnailStyles);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const handleError = useCallback(() => {
    if (imageUrl) {
      setFailedUrl(imageUrl);
    }
  }, [imageUrl]);

  if (!imageUrl || failedUrl === imageUrl) {
    return (
      <View style={[styles.placeholder, style]}>
        <AppText variant={compact ? 'caption' : 'label'} color="secondary" numberOfLines={1}>
          {fallbackLabel}
        </AppText>
      </View>
    );
  }

  return (
    <AppImage
      source={imageUrl}
      showSkeleton={false}
      animationDuration={0}
      decodeFormat="rgb"
      contentFit="cover"
      recyclingKey={imageUrl}
      onError={handleError}
      style={[styles.image, style]}
    />
  );
};

DishThumbnail.displayName = 'DishThumbnail';

export default memo(DishThumbnail);
