import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, ScrollView, Text, View, type ListRenderItem } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import AppButton from '@/components/ui/appButton/AppButton';
import AppPress from '@/components/ui/appPress/AppPress';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppInputSearch from '@/components/ui/appTextInput/AppInputSearch';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import AppSkeleton from '@/components/ui/skeleton/AppSkeleton';
import SuperGallery, { type SuperGalleryRef } from '@/components/ui/superGallery/SuperGallery';
import { chatToastManager } from '@/components/ui/toast/ChatToastManager';
import { useAlertStore } from '@/components/ui/alert/useAlertStore';
import { DEFAULT_RATIONALE_CONFIGS, showPermissionRationale } from '@/libs/permissions';
import { useNetworkStore } from '@/libs/requests-inspector';
import NavigationService from '@/navigation/NavigationService';
import { GlobalLoading } from '@/store/useLoadingStore';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens, type AppTheme } from '@/theme/Colors';
import { vs } from '@/theme/Responsive';
import { useStyles } from '@/theme/useStyles';
import createStyles from './ComponentGalleryScreen.styles';
import {
  AvatarPreview,
  BannerPreview,
  BottomSheetPreview,
  CheckboxPreview,
  CountdownPreview,
  EmptyStatePreview,
  HapticsPreview,
  HeaderRowPreview,
  IconBlurPreview,
  ImagePreview,
  OfflineTogglePreview,
  ProgressPreview,
  RecordingTimerPreview,
  SAMPLE_GALLERY_IMAGES,
  SearchInputPreview,
  SwitchPreview,
  TagPreview,
  TypographyPreview,
  VideoPreview,
} from './components/GalleryPreviews';

type Category = 'ALL' | 'BUTTONS' | 'INPUTS' | 'MEDIA' | 'FEEDBACK' | 'DEVTOOLS';

interface ComponentItem {
  id: string;
  name: string;
  category: Category;
  path: string;
  desc: string;
  badge?: string;
  renderPreview: (theme: AppTheme, onAction: (msg: string) => void) => React.ReactNode;
}

const ComponentGalleryScreen = () => {
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode] || ThemeTokens.light;
  const showToast = useAlertStore(state => state.showToast);
  const showAlert = useAlertStore(state => state.showAlert);
  const galleryRef = useRef<SuperGalleryRef>(null);

  const [activeCategory, setActiveCategory] = useState<Category>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const handleBack = useCallback(() => {
    NavigationService.back();
  }, []);

  const handleAction = useCallback(
    (msg: string) => {
      showToast(msg, 'success');
    },
    [showToast],
  );

  const handleOpenSuperGallery = useCallback(() => {
    galleryRef.current?.open(SAMPLE_GALLERY_IMAGES, 0);
  }, []);

  const handleResetFilters = useCallback(() => {
    setSearchQuery('');
    setActiveCategory('ALL');
  }, []);

  const headerPaddingStyle = useMemo(() => ({ paddingTop: insets.top + vs(8) }), [insets.top]);

  // Sắp xếp theo Top Rank: Flagship / Hiệu năng cao / Ấn tượng nhất lên đầu
  const componentsList = useMemo<ComponentItem[]>(
    () => [
      // TOP RANK: FLAGSHIP & HIGH-PERFORMANCE SHOWCASE
      {
        id: 'app-progress-bar',
        name: 'AppProgressBar (0 Re-Render %)',
        category: 'FEEDBACK',
        path: 'src/components/ui/appProgress/AppProgressBar.tsx',
        desc: 'Thanh tiến độ + chữ % chạy 100% UI Thread (GPU scaleX + AnimatedTextInput), không render lại React.',
        badge: 'UI Thread',
        renderPreview: th => <ProgressPreview theme={th} />,
      },
      {
        id: 'app-video-player',
        name: 'AppVideoPlayer (RN Video v7)',
        category: 'MEDIA',
        path: 'src/components/ui/appVideo/AppVideoPlayer.tsx',
        desc: 'Trình phát video tái sử dụng dùng react-native-video v7 (Nitro Modules) + mở fullscreen.',
        badge: 'Nitro v7',
        renderPreview: th => <VideoPreview theme={th} />,
      },
      {
        id: 'app-image',
        name: 'AppImage (Expo Image Fast-Path)',
        category: 'MEDIA',
        path: 'src/components/ui/appImage/AppImage.tsx',
        desc: 'Wrapper expo-image hỗ trợ progressive thumbnail, memory-disk cache và shimmer skeleton.',
        badge: 'Memory-Disk',
        renderPreview: () => <ImagePreview />,
      },
      {
        id: 'app-bottom-sheet',
        name: 'AppBottomSheet (120 FPS Gesture)',
        category: 'FEEDBACK',
        path: 'src/components/ui/bottomSheet/AppBottomSheet.tsx',
        desc: 'Bottom Sheet nhúng mọi nơi dùng Gesture Handler + Reanimated 4: đa snap point, chạm nền mờ đóng.',
        badge: '120 FPS',
        renderPreview: (th, onAct) => <BottomSheetPreview theme={th} onAction={onAct} />,
      },
      {
        id: 'app-switch',
        name: 'AppSwitch (120 FPS Switch)',
        category: 'INPUTS',
        path: 'src/components/ui/appSwitch/AppSwitch.tsx',
        desc: 'Công tắc bật/tắt Reanimated 4 trên UI Thread, hỗ trợ sm/md/lg, label, description và haptic.',
        badge: 'Reanimated 4',
        renderPreview: () => <SwitchPreview />,
      },
      {
        id: 'app-checkbox',
        name: 'AppCheckbox (Spring Checkbox)',
        category: 'INPUTS',
        path: 'src/components/ui/appCheckbox/AppCheckbox.tsx',
        desc: 'Checkbox hoạt ảnh spring + haptic feedback, hỗ trợ 3 kích thước sm/md/lg và Dark/Light token.',
        badge: 'Spring UI',
        renderPreview: th => <CheckboxPreview theme={th} />,
      },
      {
        id: 'app-tag',
        name: 'AppTag (Chip & Badge)',
        category: 'INPUTS',
        path: 'src/components/ui/appTag/AppTag.tsx',
        desc: 'Chip / Badge / Filter Tag chuẩn hóa 3 variant (soft/solid/outline), 5 tone màu và nút đóng onRemove.',
        badge: 'Variants',
        renderPreview: (_th, onAct) => <TagPreview onAction={onAct} />,
      },
      {
        id: 'app-avatar',
        name: 'AppAvatar (Image & Initials)',
        category: 'MEDIA',
        path: 'src/components/ui/appAvatar/AppAvatar.tsx',
        desc: 'Avatar dùng expo-image cache memory-disk, tự fallback chữ cái đầu theo tên + chấm trạng thái.',
        badge: 'ExpoImage',
        renderPreview: (_th, onAct) => <AvatarPreview onAction={onAct} />,
      },
      {
        id: 'super-banner',
        name: 'SuperBanner (Carousel)',
        category: 'MEDIA',
        path: 'src/components/ui/superBanner/SuperBanner.tsx',
        desc: 'Carousel slider dùng react-native-reanimated-carousel với dots nội suy theo tiến độ.',
        badge: '120 FPS',
        renderPreview: (_th, onAct) => <BannerPreview onAction={onAct} />,
      },
      {
        id: 'super-gallery',
        name: 'SuperGallery (Pinch Zoom)',
        category: 'MEDIA',
        path: 'src/components/ui/superGallery/SuperGallery.tsx',
        desc: 'Xem ảnh toàn màn hình hỗ trợ pinch-to-zoom, double-tap zoom và vuốt đóng mượt mà.',
        badge: 'Gesture Zoom',
        renderPreview: th => (
          <View style={styles.previewRow}>
            <AppButton size="sm" depth={3} color={th.primary} onPress={handleOpenSuperGallery}>
              Mở SuperGallery (3 Ảnh HD)
            </AppButton>
          </View>
        ),
      },
      {
        id: 'requests-inspector',
        name: 'Requests Inspector (Expo Clipboard)',
        category: 'DEVTOOLS',
        path: 'src/libs/requests-inspector/',
        desc: 'Soi full traffic HTTP/HTTPS, copy cURL qua expo-clipboard, redact token và filter nhanh.',
        badge: 'DevTool VIP',
        renderPreview: () => (
          <View style={styles.previewRow}>
            <AppButton
              size="sm"
              depth={3}
              color="#0EA5E9"
              onPress={() => useNetworkStore.getState().setModalVisible(true)}>
              Mở In-App Requests Inspector
            </AppButton>
          </View>
        ),
      },
      {
        id: 'otp-input',
        name: 'OTPInput & Timer',
        category: 'INPUTS',
        path: 'src/components/ui/OTP/',
        desc: 'Bộ nhập OTP 4 phong cách (Classic, Apple, Dashed, Revolt), SMS auto-fill và bộ đếm.',
        badge: 'Zero Re-render',
        renderPreview: () => (
          <View style={styles.previewRow}>
            <AppPress
              style={styles.demoPill}
              onPress={() => NavigationService.navigate('OtpDemoScreen')}>
              <Text style={styles.demoItemText}>Mở Màn Hình Demo OTP (4 Styles) →</Text>
            </AppPress>
          </View>
        ),
      },
      {
        id: 'swipeable-item',
        name: 'Swipeable Item (Gesture)',
        category: 'MEDIA',
        path: 'src/components/ui/swipeItem/index.tsx',
        desc: 'Thao tác vuốt mượt mà kiểu iOS Mail, tích hợp Gesture Handler + FlashList v2 120 FPS.',
        badge: 'Native Gesture',
        renderPreview: () => (
          <View style={styles.previewRow}>
            <AppPress
              style={styles.demoPill}
              onPress={() => NavigationService.navigate('SwipeableScreen')}>
              <Text style={styles.demoItemText}>Mở Danh Sách Vuốt Xóa Swipeable →</Text>
            </AppPress>
          </View>
        ),
      },

      // INTERACTIVE & FEEDBACK CORE
      {
        id: 'app-button',
        name: 'AppButton (3D Physics)',
        category: 'BUTTONS',
        path: 'src/components/ui/appButton/AppButton.tsx',
        desc: 'Nút bấm 3D depth với spring physics, dynamic shadow và debounce chống nhấn đúp.',
        badge: 'Zero Lag',
        renderPreview: (th, onAct) => (
          <View style={styles.previewRow}>
            <AppButton
              size="md"
              depth={4}
              color={th.primary}
              onPress={() => onAct('Đã bấm AppButton 3D Depth!')}>
              3D Primary
            </AppButton>
            <AppButton
              size="sm"
              depth={3}
              color={th.success}
              onPress={() => onAct('Đã bấm AppButton Compact!')}>
              Compact
            </AppButton>
          </View>
        ),
      },
      {
        id: 'app-press',
        name: 'AppPress (Touch Ripple)',
        category: 'BUTTONS',
        path: 'src/components/ui/appPress/AppPress.tsx',
        desc: 'Touchable tối ưu với Reanimated 4, ripple animation lan toả theo đúng toạ độ chạm.',
        badge: 'UI Worklet',
        renderPreview: (th, onAct) => (
          <View style={styles.previewRow}>
            <AppPress
              style={styles.rippleLargeBox}
              rippleColor={th.primary + '50'}
              rippleOpacity={0.6}
              rippleDuration={600}
              onPress={() => onAct('Đã kích hoạt hiệu ứng Touch Ripple!')}>
              <Text style={styles.rippleLargeTitle}>Chạm vào bất kỳ vị trí nào</Text>
              <Text style={styles.rippleLargeSubText}>
                Hiệu ứng Ripple lan toả từ chính toạ độ ngón tay của bạn
              </Text>
            </AppPress>
          </View>
        ),
      },
      {
        id: 'skeleton-placeholder',
        name: 'AppSkeleton (Shimmer Wave)',
        category: 'MEDIA',
        path: 'src/components/ui/skeleton/AppSkeleton.tsx',
        desc: 'Khung xương tải dữ liệu với expo-linear-gradient & Reanimated 4 hủy animation khi unmount.',
        badge: 'Shimmer Wave',
        renderPreview: () => (
          <View style={styles.previewColumn}>
            <AppSkeleton height={vs(22)} style={styles.skeletonTitleRow} />
            <AppSkeleton width="72%" height={vs(16)} />
          </View>
        ),
      },
      {
        id: 'toast-container',
        name: 'ToastContainer & ChatToast',
        category: 'FEEDBACK',
        path: 'src/components/ui/toast/ToastContainer.tsx',
        desc: 'Toast hệ thống & ChatToast gom cụm kiểu Zalo trượt từ cạnh trên, không gây re-render cây UI.',
        badge: 'Imperative Portal',
        renderPreview: (th, onAct) => (
          <View style={styles.previewRow}>
            <AppButton
              size="sm"
              depth={3}
              color={th.primary}
              onPress={() => onAct('Toast Success đã hiện!')}>
              Success Toast
            </AppButton>
            <AppButton
              size="sm"
              depth={3}
              color="#EF4444"
              onPress={() => showToast('Thông báo Lỗi hệ thống!', 'error')}>
              Error Toast
            </AppButton>
            <AppButton
              size="sm"
              depth={3}
              color="#0EA5E9"
              onPress={() =>
                chatToastManager.onNewMessage({
                  id: String(Date.now()),
                  senderId: 'demo-user',
                  senderName: 'Tuấn Dev',
                  text: 'Tin nhắn thử nghiệm gom cụm Zalo!',
                  isGroup: false,
                })
              }>
              Chat Toast
            </AppButton>
          </View>
        ),
      },
      {
        id: 'custom-alert',
        name: 'CustomAlert & AlertStore',
        category: 'FEEDBACK',
        path: 'src/components/ui/alert/CustomAlert.tsx',
        desc: 'Hộp thoại xác nhận tuỳ biến hoàn toàn UI, quản lý tập trung qua Zustand Store.',
        badge: 'Zustand Portal',
        renderPreview: () => (
          <View style={styles.previewRow}>
            <AppButton
              size="sm"
              depth={3}
              color="#F59E0B"
              onPress={() =>
                showAlert({
                  title: 'Xác nhận thao tác',
                  content: 'Đây là hộp thoại Custom Alert quản lý qua AlertStore.',
                  buttons: [
                    { text: 'Huỷ bỏ', style: 'cancel', onPress: () => {} },
                    {
                      text: 'Đồng ý',
                      onPress: () => handleAction('Đã xác nhận Alert!'),
                    },
                  ],
                })
              }>
              Mở Custom Alert
            </AppButton>
          </View>
        ),
      },
      {
        id: 'global-loading',
        name: 'GlobalLoadingComponent',
        category: 'FEEDBACK',
        path: 'src/components/ui/loading/GlobalLoadingComponent.tsx',
        desc: 'Màn chắn loading toàn cục dạng ref-counted, điều khiển dễ dàng qua GlobalLoading store.',
        badge: 'Portal Overlay',
        renderPreview: th => (
          <View style={styles.previewRow}>
            <AppButton
              size="sm"
              depth={3}
              color={th.primary}
              onPress={() => {
                GlobalLoading.show('Đang tải dữ liệu mẫu (1.5s)...');
                setTimeout(() => {
                  GlobalLoading.hide();
                  handleAction('Đã tải dữ liệu thành công!');
                }, 1500);
              }}>
              Bật Global Loading (1.5s)
            </AppButton>
          </View>
        ),
      },
      {
        id: 'haptic-feedback',
        name: 'Haptic Feedback (Expo Haptics)',
        category: 'BUTTONS',
        path: 'src/utils/haptics.ts',
        desc: 'Tiện ích rung phản hồi native chuẩn iOS/Android (Light, Success, Error), fallback an toàn.',
        badge: 'Expo Haptics',
        renderPreview: (th, onAct) => <HapticsPreview theme={th} onAction={onAct} />,
      },

      // PRODUCTION SCREENS & FORMS
      {
        id: 'settings-security',
        name: 'Settings & Biometric Security',
        category: 'FEEDBACK',
        path: 'src/screens/settings/SettingsScreen.tsx',
        desc: 'Màn Cài đặt mẫu: Theme/Ngôn ngữ, Khoá FaceID/Vân tay (MMKV AES), Tải file % & Dọn Cache.',
        badge: 'Production',
        renderPreview: () => (
          <View style={styles.previewRow}>
            <AppPress
              style={styles.demoPill}
              haptic
              onPress={() => NavigationService.navigate('SettingsScreen')}>
              <Text style={styles.demoItemText}>Mở Màn Cài Đặt & Bảo Mật →</Text>
            </AppPress>
          </View>
        ),
      },
      // @module:map:start
      {
        id: 'interactive-map',
        name: 'Interactive Map (Leaflet + OSRM)',
        category: 'MEDIA',
        path: 'src/screens/map/MapScreen.tsx',
        desc: 'Bản đồ 100% Free: Tìm kiếm Photon/Nominatim/Open-Meteo, GPS Vị trí của tôi, ghim A→B, chỉ đường OSRM & đo Haversine.',
        badge: '100% Free',
        renderPreview: () => (
          <View style={styles.previewRow}>
            <AppPress
              style={styles.demoPill}
              haptic
              onPress={() => NavigationService.navigate('MapScreen')}>
              <Text style={styles.demoItemText}>Mở Bản Đồ & Chỉ Đường →</Text>
            </AppPress>
          </View>
        ),
      },
      // @module:map:end
      {
        id: 'in-app-webview',
        name: 'In-App WebView Browser',
        category: 'DEVTOOLS',
        path: 'src/screens/webview/WebViewScreen.tsx',
        desc: 'Trình duyệt nội bộ mở Privacy Policy / Docs với AppProgressBar 0 re-render & thanh Back/Forward.',
        badge: 'WebView',
        renderPreview: () => (
          <View style={styles.previewRow}>
            <AppPress
              style={styles.demoPill}
              haptic
              onPress={() =>
                NavigationService.navigate('WebViewScreen', {
                  url: 'https://reactnative.dev',
                  title: 'React Native Docs',
                })
              }>
              <Text style={styles.demoItemText}>Mở Trình Duyệt Nội Bộ →</Text>
            </AppPress>
          </View>
        ),
      },
      {
        id: 'multi-input',
        name: 'AppTextInput & Register Form',
        category: 'INPUTS',
        path: 'src/components/ui/appTextInput/AppTextInput.tsx',
        desc: 'Input tích hợp react-hook-form + Zod validation, tối ưu re-render và hỗ trợ bàn phím.',
        badge: 'Form Hook',
        renderPreview: () => (
          <View style={styles.previewRow}>
            <AppPress
              style={styles.demoPill}
              onPress={() => NavigationService.navigate('RegisterScreen')}>
              <Text style={styles.demoItemText}>Mở Biểu Mẫu Đăng Ký Test Form →</Text>
            </AppPress>
          </View>
        ),
      },
      {
        id: 'app-input-search',
        name: 'AppInputSearch',
        category: 'INPUTS',
        path: 'src/components/ui/appTextInput/AppInputSearch.tsx',
        desc: 'Thanh tìm kiếm có nút Clear tức thì, custom icon vị trí trái/phải và theme token chuẩn.',
        badge: 'Search UI',
        renderPreview: () => <SearchInputPreview />,
      },
      {
        id: 'countdown-timer',
        name: 'Countdown (UI Thread)',
        category: 'INPUTS',
        path: 'src/components/ui/countdown/Countdown.tsx',
        desc: 'Bộ đếm ngược dùng AnimatedTextInput + AppState sync, không gây React re-render mỗi giây.',
        badge: 'Reanimated 4',
        renderPreview: (th, onAct) => <CountdownPreview theme={th} onAction={onAct} />,
      },
      {
        id: 'recording-timer',
        name: 'RecordingTimer (MM:SS)',
        category: 'INPUTS',
        path: 'src/components/ui/recordingTimer/RecordingTimer.tsx',
        desc: 'Đồng hồ quay video chấm đỏ nhấp nháy chạy qua SharedValue & AnimatedProps trên UI thread.',
        badge: 'Worklet UI',
        renderPreview: th => <RecordingTimerPreview theme={th} />,
      },

      // HARDWARE & CAMERA
      {
        id: 'qr-barcode-scanner',
        name: 'QR & Barcode Scanner',
        category: 'MEDIA',
        path: 'src/screens/qrScan/',
        desc: 'Quét mã QR/Barcode live qua expo-camera, quét ảnh thư viện bằng expo-image-picker, flash & zoom.',
        badge: 'Expo Picker',
        renderPreview: () => (
          <View style={styles.previewRow}>
            <AppPress
              style={styles.demoPill}
              onPress={() => NavigationService.navigate('QrScanScreen')}>
              <Text style={styles.demoItemText}>Khởi Động Trình Quét QR & Barcode →</Text>
            </AppPress>
          </View>
        ),
      },
      {
        id: 'camera-module',
        name: 'Pro Camera Module',
        category: 'MEDIA',
        path: 'src/screens/camera/',
        desc: 'Chụp ảnh độ phân giải cao, quay video kèm RecordingTimer và lưu Media Library.',
        badge: 'Expo Media',
        renderPreview: () => (
          <View style={styles.previewRow}>
            <AppPress
              style={styles.demoPill}
              onPress={() => NavigationService.navigate('CameraScreen')}>
              <Text style={styles.demoItemText}>Mở Camera & Ghi Hình Native →</Text>
            </AppPress>
          </View>
        ),
      },
      {
        id: 'camera-viewfinder',
        name: 'CameraViewfinder',
        category: 'MEDIA',
        path: 'src/components/ui/cameraViewfinder/CameraViewfinder.tsx',
        desc: 'Khung ngắm camera tích hợp expo-camera + tia quét laser trên UI Thread khi isScanning bật.',
        badge: 'Expo Camera',
        renderPreview: () => (
          <View style={styles.previewRow}>
            <AppPress
              style={styles.demoPill}
              onPress={() => NavigationService.navigate('QrScanScreen')}>
              <Text style={styles.demoItemText}>Test Trực Tiếp Trong QrScanScreen →</Text>
            </AppPress>
          </View>
        ),
      },

      // LAYOUT, MODALS & SYSTEM
      {
        id: 'app-header-row',
        name: 'AppHeader & Row',
        category: 'BUTTONS',
        path: 'src/components/ui/appHeader/AppHeader.tsx',
        desc: 'Thanh điều hướng chuẩn safe-area, nút Back tự động và bố cục Row flexbox 2 cột.',
        badge: 'Layout Core',
        renderPreview: (_th, onAct) => <HeaderRowPreview onAction={onAct} />,
      },
      {
        id: 'app-text',
        name: 'AppText (Design Typography)',
        category: 'FEEDBACK',
        path: 'src/components/ui/appText/AppText.tsx',
        desc: 'Hệ thống Typography đa variant (display, h1..h3, subtitle, body, caption) đồng bộ dark/light.',
        badge: 'Tokens',
        renderPreview: () => <TypographyPreview />,
      },
      {
        id: 'empty-state',
        name: 'EmptyState',
        category: 'FEEDBACK',
        path: 'src/components/ui/emptyState/EmptyState.tsx',
        desc: 'UI chuẩn cho trạng thái không có dữ liệu, lỗi nhẹ hoặc bộ lọc rỗng kèm nút hành động.',
        badge: 'Reusable UI',
        renderPreview: (th, onAct) => <EmptyStatePreview theme={th} onAction={onAct} />,
      },
      {
        id: 'icon-button-blur',
        name: 'IconButton & BlurContainer',
        category: 'BUTTONS',
        path: 'src/components/ui/iconButton/IconButton.tsx',
        desc: 'Nút icon kính mờ dùng expo-blur trên iOS và fallback GPU tối ưu trên Android.',
        badge: 'Expo Blur',
        renderPreview: (_th, onAct) => <IconBlurPreview onAction={onAct} />,
      },
      {
        id: 'app-screen-overlay',
        name: 'AppScreen & FullOverlay',
        category: 'BUTTONS',
        path: 'src/components/ui/appScreen/AppScreen.tsx',
        desc: 'Shell bọc màn hình tự động cấu hình SafeAreaView, StatusBar và màu nền theo theme.',
        badge: 'Safe Area',
        renderPreview: () => (
          <View style={styles.previewRow}>
            <View style={styles.demoPill}>
              <Text style={styles.demoItemText}>Active Theme Token: {mode.toUpperCase()}</Text>
            </View>
          </View>
        ),
      },
      {
        id: 'bottom-sheet-modal',
        name: 'Native Bottom Sheet (MyModal)',
        category: 'FEEDBACK',
        path: 'src/screens/home/MyModalScreen.tsx',
        desc: 'Bottom Sheet dạng Solid Card, grabber pill, chạm ngoài đóng nhanh và hỗ trợ safe area.',
        badge: 'Solid Sheet',
        renderPreview: () => (
          <View style={styles.previewRow}>
            <AppPress
              style={styles.demoPill}
              onPress={() => NavigationService.navigate('MyModalScreen')}>
              <Text style={styles.demoItemText}>Mở Cửa Sổ Bottom Sheet →</Text>
            </AppPress>
          </View>
        ),
      },
      {
        id: 'permission-modal',
        name: 'Universal Permission Modal',
        category: 'FEEDBACK',
        path: 'src/libs/permissions/PermissionModal.tsx',
        desc: 'Hộp thoại giải thích lý do xin quyền (Rationale Modal) trước prompt native của hệ điều hành.',
        badge: 'System Modal',
        renderPreview: () => (
          <View style={styles.previewRow}>
            <AppButton
              size="sm"
              depth={3}
              color="#10B981"
              onPress={() =>
                showPermissionRationale(DEFAULT_RATIONALE_CONFIGS.camera, () =>
                  handleAction('Đã nhận phê duyệt từ Permission Modal!'),
                )
              }>
              Gọi Permission Rationale Modal
            </AppButton>
          </View>
        ),
      },
      {
        id: 'offline-banner',
        name: 'OfflineBanner & AppGateOverlay',
        category: 'FEEDBACK',
        path: 'src/components/portals/OfflineBanner.tsx',
        desc: 'Banner cảnh báo mất mạng toàn cục & overlay Bảo trì / Force Update qua useFeatureFlagStore.',
        badge: 'Zero Cost Online',
        renderPreview: th => <OfflineTogglePreview theme={th} />,
      },

      // DEVTOOLS & OBSERVABILITY
      {
        id: 'dev-hud',
        name: 'FpsHUD & DevHUD',
        category: 'DEVTOOLS',
        path: 'src/components/portals/FpsHUD.tsx',
        desc: 'Widget nổi đo FPS trên UI Thread + hiển thị tốc độ chuyển trang + copy tên màn hình.',
        badge: 'Reanimated 4',
        renderPreview: () => (
          <View style={styles.previewRow}>
            <AppPress
              style={styles.demoPill}
              onPress={() => handleAction('Widget HUD đang chạy ở góc dưới màn hình!')}>
              <Text style={styles.demoItemText}>Widget HUD (Kéo thả tự do trên màn hình)</Text>
            </AppPress>
          </View>
        ),
      },
      {
        id: 'theme-switch',
        name: 'ButtonSwitchTheme',
        category: 'DEVTOOLS',
        path: 'src/components/portals/ButtonSwitchTheme.tsx',
        desc: 'Floating pill chuyển đổi tức thì 3 chế độ: Sáng, Tối và Tự động theo OS.',
        badge: 'Zustand 5',
        renderPreview: () => (
          <View style={styles.previewRow}>
            <AppPress
              style={styles.demoPill}
              onPress={() => handleAction('Nút đổi theme nằm ở góc phải màn hình!')}>
              <Text style={styles.demoItemText}>Nút Theme Floating (Góc phải dưới)</Text>
            </AppPress>
          </View>
        ),
      },
      {
        id: 'crash-test-flight-recorder',
        name: 'CrashTestButton & FlightRecorder',
        category: 'DEVTOOLS',
        path: 'src/components/portals/CrashTestFloatingButton.tsx',
        desc: 'Nút kéo thả test JS/Native Crashlytics & Flight Recorder lưu breadcrumbs offline trong MMKV.',
        badge: 'Observability',
        renderPreview: () => (
          <View style={styles.previewRow}>
            <AppPress
              style={styles.demoPill}
              onPress={() => NavigationService.navigate('FlightRecorderScreen')}>
              <Text style={styles.demoItemText}>Mở Flight Recorder Logs →</Text>
            </AppPress>
          </View>
        ),
      },
    ],
    [
      styles.demoPill,
      styles.previewRow,
      styles.previewColumn,
      styles.demoItemText,
      styles.rippleLargeBox,
      styles.rippleLargeSubText,
      styles.rippleLargeTitle,
      styles.skeletonTitleRow,
      mode,
      showAlert,
      showToast,
      handleAction,
      handleOpenSuperGallery,
    ],
  );

  const filteredComponents = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();
    return componentsList.filter(item => {
      const matchCategory = activeCategory === 'ALL' || item.category === activeCategory;
      if (!matchCategory) return false;
      if (!keyword) return true;
      return (
        item.name.toLowerCase().includes(keyword) ||
        item.desc.toLowerCase().includes(keyword) ||
        item.path.toLowerCase().includes(keyword) ||
        (item.badge?.toLowerCase().includes(keyword) ?? false)
      );
    });
  }, [activeCategory, componentsList, searchQuery]);

  const categories: { key: Category; label: string }[] = useMemo(
    () => [
      { key: 'ALL', label: 'Tất cả' },
      { key: 'BUTTONS', label: 'Nút & Layout' },
      { key: 'INPUTS', label: 'Biểu Mẫu & Timer' },
      { key: 'MEDIA', label: 'Media & Video' },
      { key: 'FEEDBACK', label: 'UI & Feedback' },
      { key: 'DEVTOOLS', label: 'DevTools' },
    ],
    [],
  );

  const keyExtractor = useCallback((item: ComponentItem) => item.id, []);

  const renderItem = useCallback<ListRenderItem<ComponentItem>>(
    ({ item }) => (
      <View style={styles.componentCard}>
        <View style={styles.cardHeader}>
          <View style={styles.cardTitleRow}>
            <Text style={styles.componentName}>{item.name}</Text>
          </View>
          {Boolean(item.badge) && (
            <View style={styles.badgeZeroLag}>
              <Text style={styles.badgeZeroLagText}>{item.badge}</Text>
            </View>
          )}
        </View>

        <Text style={styles.componentPath}>{item.path}</Text>
        <Text style={styles.componentDesc}>{item.desc}</Text>

        <View style={styles.previewBox}>
          <Text style={styles.previewLabel}>Interactive Demo</Text>
          {item.renderPreview(theme, handleAction)}
        </View>
      </View>
    ),
    [styles, theme, handleAction],
  );

  const renderEmpty = useCallback(
    () => (
      <EmptyState
        title="Không tìm thấy component"
        description="Thử từ khoá khác hoặc xoá bộ lọc hiện tại"
        actionLabel="Xoá bộ lọc"
        onAction={handleResetFilters}
      />
    ),
    [handleResetFilters],
  );

  return (
    <AppScreen edges={[]} backgroundColor={theme.background}>
      <View style={styles.root}>
        {/* Header */}
        <View style={[styles.header, headerPaddingStyle]}>
          <View style={styles.headerTop}>
            <AppPress onPress={handleBack} style={styles.backButton}>
              <Text style={styles.backButtonText}>← {t('common.back') || 'Quay lại'}</Text>
            </AppPress>
            <View style={styles.headerBadge}>
              <Text style={styles.headerBadgeText}>{filteredComponents.length} COMPONENT</Text>
            </View>
          </View>

          <Text style={styles.title}>Thư Viện Component</Text>
          <Text style={styles.subtitle}>
            Tổng hợp và test trực tiếp toàn bộ UI Kit, Media & DevTools theo thứ tự nổi bật
          </Text>
        </View>

        {/* Search & Category Filters */}
        <View style={styles.filterContainer}>
          <AppInputSearch
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Tìm nhanh 35+ component..."
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {categories.map(cat => {
              const isActive = activeCategory === cat.key;
              const count =
                cat.key === 'ALL'
                  ? componentsList.length
                  : componentsList.filter(c => c.category === cat.key).length;

              return (
                <AppPress
                  key={cat.key}
                  onPress={() => setActiveCategory(cat.key)}
                  style={[styles.filterPill, isActive && styles.filterPillActive]}>
                  <Text style={[styles.filterText, isActive && styles.filterTextActive]}>
                    {cat.label}
                  </Text>
                  <Text style={[styles.filterCount, isActive && styles.filterCountActive]}>
                    ({count})
                  </Text>
                </AppPress>
              );
            })}
          </ScrollView>
        </View>

        {/* Components List */}
        <FlatList
          data={filteredComponents}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          initialNumToRender={5}
          maxToRenderPerBatch={4}
          windowSize={5}
          removeClippedSubviews
        />

        <SuperGallery ref={galleryRef} />
      </View>
    </AppScreen>
  );
};

export default memo(ComponentGalleryScreen);
