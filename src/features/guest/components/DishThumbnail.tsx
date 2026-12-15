import React, { memo, useEffect, useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import AppImage from '@/components/ui/appImage/AppImage';
import AppText from '@/components/ui/appText/AppText';
import { useThemeStore } from '@/store/useThemeStore';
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
  useThemeStore(state => state.mode);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [imageUrl]);

  if (!imageUrl || hasError) {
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
      contentFit="cover"
      recyclingKey={imageUrl}
      onError={() => setHasError(true)}
      style={[styles.image, style]}
    />
  );
};

DishThumbnail.displayName = 'DishThumbnail';

export default memo(DishThumbnail);
