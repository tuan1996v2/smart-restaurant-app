import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppText from '@/components/ui/appText/AppText';
import { useFeatureFlagStore } from '@/store/useFeatureFlagStore';
import { useStyles } from '@/theme/useStyles';
import { vs } from '@/theme/Responsive';
import { createOfflineBannerStyles } from './OfflineBanner.styles';

/**
 * Global Offline Banner — chỉ render khi `useFeatureFlagStore.isOffline === true`.
 * Trả về `null` khi online để không tốn bất kỳ chi phí render hay layout nào.
 */
const OfflineBanner: React.FC = () => {
  const isOffline = useFeatureFlagStore(state => state.isOffline);
  const insets = useSafeAreaInsets();
  const styles = useStyles(createOfflineBannerStyles);

  const paddingTopStyle = useMemo(() => ({ paddingTop: insets.top + vs(6) }), [insets.top]);

  if (!isOffline) {
    return null;
  }

  return (
    <View style={[styles.banner, paddingTopStyle]} accessibilityRole="alert">
      <AppText variant="caption" color="inverted" weight="semibold" align="center">
        Không có kết nối mạng. Một số tính năng có thể tạm gián đoạn.
      </AppText>
    </View>
  );
};

export default React.memo(OfflineBanner);
