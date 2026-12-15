import React, { memo, useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { cancelAnimation, useSharedValue, withTiming } from 'react-native-reanimated';
import AppButton from '@/components/ui/appButton/AppButton';
import AppAvatar from '@/components/ui/appAvatar/AppAvatar';
import AppCheckbox from '@/components/ui/appCheckbox/AppCheckbox';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppImage from '@/components/ui/appImage/AppImage';
import AppPress from '@/components/ui/appPress/AppPress';
import AppProgressBar from '@/components/ui/appProgress/AppProgressBar';
import AppSwitch from '@/components/ui/appSwitch/AppSwitch';
import AppTag from '@/components/ui/appTag/AppTag';
import AppText from '@/components/ui/appText/AppText';
import AppInputSearch from '@/components/ui/appTextInput/AppInputSearch';
import AppVideoPlayer from '@/components/ui/appVideo/AppVideoPlayer';
import AppBottomSheet from '@/components/ui/bottomSheet/AppBottomSheet';
import Countdown from '@/components/ui/countdown/Countdown';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import { IconButton } from '@/components/ui/iconButton/IconButton';
import { RecordingTimer } from '@/components/ui/recordingTimer/RecordingTimer';
import { Row } from '@/components/ui/row/Row';
import SuperBanner, { type BannerItem } from '@/components/ui/superBanner/SuperBanner';
import * as AppIcons from '@/assets/icon';
import NavigationService from '@/navigation/NavigationService';
import { useFeatureFlagStore } from '@/store/useFeatureFlagStore';
import { type AppTheme } from '@/theme/Colors';
import { s, vs } from '@/theme/Responsive';
import { useStyles } from '@/theme/useStyles';
import { hapticFeedback } from '@/utils/haptics';
import createStyles from '../ComponentGalleryScreen.styles';

export const SAMPLE_DEMO_VIDEO_URL = 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8';

export const SAMPLE_GALLERY_IMAGES = [
  'https://picsum.photos/seed/gallery-1/900/600',
  'https://picsum.photos/seed/gallery-2/900/600',
  'https://picsum.photos/seed/gallery-3/900/600',
];

const SAMPLE_BANNERS: BannerItem[] = [
  {
    id: 'b1',
    imageUrl: 'https://picsum.photos/seed/banner-perf-1/800/400',
    title: 'Reanimated 4 Carousel',
    subtitle: 'Scroll mượt 120 FPS với interpolating dots',
  },
  {
    id: 'b2',
    imageUrl: 'https://picsum.photos/seed/banner-perf-2/800/400',
    title: 'Expo Image Memory-Disk',
    subtitle: 'Decoding bất đồng bộ, zero flicker khi lướt',
  },
];

interface ActionProps {
  theme: AppTheme;
  onAction: (msg: string) => void;
}

export const SearchInputPreview = memo(() => {
  const styles = useStyles(createStyles);
  const [query, setQuery] = useState('');

  return (
    <View style={styles.previewColumn}>
      <AppInputSearch
        value={query}
        onChangeText={setQuery}
        placeholder="Tìm kiếm component, màn hình..."
      />
      <AppText variant="caption" color="secondary" style={styles.searchResultText}>
        {query ? `Từ khoá đang nhập: "${query}"` : 'Nhập text để test nút Clear & focus UI'}
      </AppText>
    </View>
  );
});

export const CountdownPreview = memo(({ theme, onAction }: ActionProps) => {
  const styles = useStyles(createStyles);
  const [resetKey, setResetKey] = useState(0);

  return (
    <View style={styles.timerRow}>
      <View style={styles.timerBadgeBox}>
        <Countdown
          key={resetKey}
          initialSeconds={60}
          prefix="Còn "
          onFinished={() => onAction('Countdown đã kết thúc!')}
        />
      </View>
      <AppButton size="sm" depth={3} color={theme.primary} onPress={() => setResetKey(k => k + 1)}>
        Reset 60s
      </AppButton>
    </View>
  );
});

export const RecordingTimerPreview = memo(({ theme }: { theme: AppTheme }) => {
  const styles = useStyles(createStyles);
  // RecordingTimer expects milliseconds and hides at 0 -> keep >= 1000ms so pill stays visible
  const elapsedTime = useSharedValue(1000);
  const [isRecording, setIsRecording] = useState(false);

  useEffect(() => {
    if (!isRecording) {
      elapsedTime.value = 1000;
      return;
    }
    elapsedTime.value = 1000;
    const timer = setInterval(() => {
      elapsedTime.value += 1000;
    }, 1000);
    return () => clearInterval(timer);
  }, [isRecording, elapsedTime]);

  return (
    <View style={styles.timerRow}>
      <RecordingTimer elapsedTime={elapsedTime} />
      <AppButton
        size="sm"
        depth={3}
        color={isRecording ? theme.error : theme.primary}
        onPress={() => setIsRecording(prev => !prev)}>
        {isRecording ? 'Dừng Timer' : 'Chạy Timer'}
      </AppButton>
    </View>
  );
});

export const VideoPreview = memo(({ theme }: { theme: AppTheme }) => {
  const styles = useStyles(createStyles);

  const openFullscreen = useCallback(() => {
    NavigationService.navigate('VideoScreen', { videoURL: SAMPLE_DEMO_VIDEO_URL });
  }, []);

  return (
    <View style={styles.previewColumn}>
      <AppVideoPlayer
        source={SAMPLE_DEMO_VIDEO_URL}
        poster="https://picsum.photos/seed/video-poster/800/450"
        autoPlay={false}
        loop
        controls
        style={styles.previewVideo}
      />
      <AppButton size="sm" depth={3} color={theme.primary} onPress={openFullscreen}>
        Mở Fullscreen VideoScreen
      </AppButton>
    </View>
  );
});

export const ImagePreview = memo(() => {
  const styles = useStyles(createStyles);

  return (
    <AppImage
      source="https://picsum.photos/seed/app-image-hd/800/450"
      thumbnailSource="https://picsum.photos/seed/app-image-hd/120/68"
      showSkeleton
      resizeMode="cover"
      style={styles.previewImage}
    />
  );
});

export const BannerPreview = memo(({ onAction }: { onAction: (msg: string) => void }) => {
  const styles = useStyles(createStyles);

  return (
    <View style={styles.previewBannerWrap}>
      <SuperBanner
        data={SAMPLE_BANNERS}
        height={vs(140)}
        autoplay={false}
        onPressItem={item => onAction(`Đã chọn banner: ${item.title ?? item.id}`)}
      />
    </View>
  );
});

export const IconBlurPreview = memo(({ onAction }: { onAction: (msg: string) => void }) => {
  const styles = useStyles(createStyles);

  return (
    <View style={styles.iconRow}>
      <IconButton onPress={() => onAction('IconButton Heart')}>
        <AppIcons.IconHeart width={s(18)} height={s(18)} fill="#F43F5E" />
      </IconButton>
      <IconButton onPress={() => onAction('IconButton Camera')}>
        <AppIcons.IconCamera width={s(18)} height={s(18)} fill="#FFFFFF" />
      </IconButton>
      <IconButton onPress={() => onAction('IconButton Share')}>
        <AppIcons.IconShare width={s(18)} height={s(18)} fill="#38BDF8" />
      </IconButton>
    </View>
  );
});

export const HeaderRowPreview = memo(({ onAction }: { onAction: (msg: string) => void }) => {
  const styles = useStyles(createStyles);

  return (
    <View style={styles.headerPreviewWrap}>
      <AppHeader
        title="AppHeader Chuẩn"
        subtitle="SafeTop • Back • Right Slot"
        safeTop={false}
        onBackPress={() => onAction('Nút Back trên AppHeader đã bấm')}
      />
      <Row style={styles.rowPreviewBox}>
        <View style={styles.rowCell}>
          <AppText variant="caption" color="accent" weight="semibold">
            Row Col 1
          </AppText>
        </View>
        <View style={styles.rowCell}>
          <AppText variant="caption" color="accent" weight="semibold">
            Row Col 2
          </AppText>
        </View>
      </Row>
    </View>
  );
});

export const EmptyStatePreview = memo(({ theme, onAction }: ActionProps) => {
  const styles = useStyles(createStyles);

  return (
    <EmptyState
      icon={<AppIcons.IconSearch width={s(24)} height={s(24)} fill={theme.textSecondary} />}
      title="Chưa có dữ liệu"
      description="Khung trạng thái trống tái sử dụng với action nút chuẩn"
      actionLabel="Thử lại"
      onAction={() => onAction('EmptyState CTA đã được kích hoạt!')}
      style={styles.emptyPreview}
    />
  );
});

export const TypographyPreview = memo(() => {
  const styles = useStyles(createStyles);

  return (
    <View style={styles.typographyStack}>
      <AppText variant="h3" weight="bold">
        Heading H3 • Bold Token
      </AppText>
      <AppText variant="subtitle" color="accent">
        Subtitle • Accent Color Token
      </AppText>
      <AppText variant="body" color="secondary">
        Body copy tự động đổi màu theo theme Sáng / Tối.
      </AppText>
      <AppText variant="caption" color="success">
        Caption • Success Semantic Token
      </AppText>
    </View>
  );
});

export const OfflineTogglePreview = memo(({ theme }: { theme: AppTheme }) => {
  const styles = useStyles(createStyles);
  const isOffline = useFeatureFlagStore(state => state.isOffline);
  const setOffline = useFeatureFlagStore(state => state.setOffline);

  return (
    <View style={styles.previewRow}>
      <AppButton
        size="sm"
        depth={3}
        color={isOffline ? theme.error : theme.primary}
        onPress={() => setOffline(!isOffline)}>
        {isOffline ? 'Tắt Giả Lập Offline' : 'Bật OfflineBanner'}
      </AppButton>
      <AppPress style={styles.demoPill} onPress={() => setOffline(false)}>
        <Text style={styles.demoItemText}>Trạng thái: {isOffline ? 'Offline' : 'Online'}</Text>
      </AppPress>
    </View>
  );
});

export const ProgressPreview = memo(({ theme }: { theme: AppTheme }) => {
  const styles = useStyles(createStyles);
  const progress = useSharedValue(0.35);

  useEffect(
    () => () => {
      cancelAnimation(progress);
    },
    [progress],
  );

  const handleAnimate = useCallback(() => {
    progress.value = 0;
    progress.value = withTiming(1, { duration: 1200 });
  }, [progress]);

  return (
    <View style={styles.previewColumn}>
      <AppProgressBar progress={progress} label="Download Progress (UI Thread)" />
      <AppButton size="sm" depth={3} color={theme.primary} onPress={handleAnimate}>
        Chạy Thử 0% -&gt; 100%
      </AppButton>
    </View>
  );
});

export const HapticsPreview = memo(
  ({ theme, onAction }: { theme: AppTheme; onAction: (msg: string) => void }) => {
    const styles = useStyles(createStyles);

    return (
      <View style={styles.previewRow}>
        <AppButton
          size="sm"
          depth={3}
          haptic={false}
          color={theme.primary}
          onPress={() => {
            hapticFeedback.light();
            onAction('Haptic Light');
          }}>
          Light
        </AppButton>
        <AppButton
          size="sm"
          depth={3}
          haptic={false}
          color={theme.success}
          onPress={() => {
            hapticFeedback.success();
            onAction('Haptic Success');
          }}>
          Success
        </AppButton>
        <AppButton
          size="sm"
          depth={3}
          haptic={false}
          color={theme.error}
          onPress={() => {
            hapticFeedback.error();
            onAction('Haptic Error');
          }}>
          Error
        </AppButton>
      </View>
    );
  },
);

export const BottomSheetPreview = memo(
  ({ theme, onAction }: { theme: AppTheme; onAction: (msg: string) => void }) => {
    const styles = useStyles(createStyles);
    const [visible, setVisible] = useState(false);

    return (
      <View style={styles.previewRow}>
        <AppButton size="sm" depth={3} color={theme.primary} onPress={() => setVisible(true)}>
          Mở AppBottomSheet (Snap 45% / 80%)
        </AppButton>
        <AppBottomSheet
          visible={visible}
          onClose={() => setVisible(false)}
          title="Bộ lọc & Tuỳ chọn nhanh"
          subtitle="Kéo thanh trên cùng để chuyển Snap Point hoặc kéo xuống để đóng"
          snapPoints={[0.45, 0.8]}>
          <View style={styles.previewColumn}>
            <AppText variant="bodySm" color="secondary">
              Sheet chạy 100% trên UI Thread (Gesture Handler + Reanimated 4), chạm nền mờ hoặc nút
              Back Android để đóng mượt mà.
            </AppText>
            <AppButton
              size="md"
              depth={4}
              color={theme.primary}
              onPress={() => {
                setVisible(false);
                onAction('Đã xác nhận từ AppBottomSheet!');
              }}>
              Xác nhận & Đóng Sheet
            </AppButton>
          </View>
        </AppBottomSheet>
      </View>
    );
  },
);

export const SwitchPreview = memo(() => {
  const styles = useStyles(createStyles);
  const [smVal, setSmVal] = useState(true);
  const [mdVal, setMdVal] = useState(false);
  const [lgVal, setLgVal] = useState(true);

  return (
    <View style={styles.previewColumn}>
      <AppSwitch
        size="sm"
        value={smVal}
        onValueChange={setSmVal}
        label="Size sm (Compact)"
        description="Phù hợp Settings row, 120 FPS Reanimated 4"
      />
      <AppSwitch size="md" value={mdVal} onValueChange={setMdVal} label="Size md (Standard)" />
      <View style={styles.previewRow}>
        <AppSwitch size="lg" value={lgVal} onValueChange={setLgVal} label="Size lg" />
        <AppSwitch size="sm" value={true} disabled onValueChange={setSmVal} label="Disabled" />
      </View>
    </View>
  );
});

export const CheckboxPreview = memo(({ theme }: { theme: AppTheme }) => {
  const styles = useStyles(createStyles);
  const [agree, setAgree] = useState(true);
  const [remember, setRemember] = useState(false);
  const [customColor, setCustomColor] = useState(true);

  return (
    <View style={styles.previewColumn}>
      <AppCheckbox
        size="sm"
        checked={agree}
        onChange={setAgree}
        label="Size sm — Đồng ý điều khoản sử dụng"
        description="Tick vẽ bằng Animated spring + Haptic Feedback"
      />
      <AppCheckbox
        size="md"
        checked={remember}
        onChange={setRemember}
        label="Size md — Ghi nhớ phiên đăng nhập"
      />
      <AppCheckbox
        size="lg"
        checked={customColor}
        color={theme.success}
        onChange={setCustomColor}
        label="Size lg — Màu tuỳ chỉnh (theme.success)"
      />
    </View>
  );
});

export const TagPreview = memo(({ onAction }: { onAction: (msg: string) => void }) => {
  const styles = useStyles(createStyles);
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'fast' | 'native'>('fast');
  const [showRemovable, setShowRemovable] = useState(true);

  return (
    <View style={styles.previewColumn}>
      <View style={styles.previewRow}>
        <AppTag
          label="Tất cả"
          size="sm"
          selected={selectedFilter === 'all'}
          onPress={() => setSelectedFilter('all')}
        />
        <AppTag
          label="120 FPS"
          size="sm"
          tone="success"
          selected={selectedFilter === 'fast'}
          onPress={() => setSelectedFilter('fast')}
        />
        <AppTag
          label="Fabric"
          size="sm"
          tone="primary"
          selected={selectedFilter === 'native'}
          onPress={() => setSelectedFilter('native')}
        />
      </View>
      <View style={styles.previewRow}>
        <AppTag label="Soft Warning" size="sm" tone="warning" variant="soft" />
        <AppTag label="Solid Error" size="sm" tone="error" variant="solid" />
        <AppTag label="Outline" size="sm" tone="neutral" variant="outline" />
        {showRemovable ? (
          <AppTag
            label="Đóng Tag"
            size="sm"
            tone="primary"
            variant="soft"
            onRemove={() => {
              setShowRemovable(false);
              onAction('Đã xoá AppTag');
            }}
          />
        ) : (
          <AppTag
            label="+ Hiện lại Tag"
            size="sm"
            tone="success"
            variant="outline"
            onPress={() => setShowRemovable(true)}
          />
        )}
      </View>
    </View>
  );
});

export const AvatarPreview = memo(({ onAction }: { onAction: (msg: string) => void }) => {
  const styles = useStyles(createStyles);

  return (
    <View style={styles.previewColumn}>
      <View style={styles.previewRow}>
        <AppAvatar
          uri={SAMPLE_GALLERY_IMAGES[0]}
          name="Expo Image"
          size="lg"
          status="online"
          onPress={() => onAction('AppAvatar: Ảnh cached memory-disk')}
        />
        <AppAvatar
          name="Tuấn Nguyễn"
          size="lg"
          status="online"
          onPress={() => onAction('AppAvatar: Tuấn Nguyễn (Online)')}
        />
        <AppAvatar name="React Native" size="md" status="busy" />
        <AppAvatar name="VTS" size="sm" status="offline" />
        <AppAvatar name="A" size="xs" />
      </View>
      <AppText variant="caption" color="secondary">
        Hỗ trợ 5 size (xs → xl), ExpoImage cache & fallback 2 chữ cái tự động
      </AppText>
    </View>
  );
});
