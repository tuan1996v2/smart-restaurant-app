import React, { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import * as Application from 'expo-application';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as AppIcons from '@/assets/icon';
import { useAlertStore } from '@/components/ui/alert/useAlertStore';
import AppAvatar from '@/components/ui/appAvatar/AppAvatar';
import AppButton from '@/components/ui/appButton/AppButton';
import AppCheckbox from '@/components/ui/appCheckbox/AppCheckbox';
import AppPress from '@/components/ui/appPress/AppPress';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppSwitch from '@/components/ui/appSwitch/AppSwitch';
import AppTag from '@/components/ui/appTag/AppTag';
import AppText from '@/components/ui/appText/AppText';
import AppBottomSheet from '@/components/ui/bottomSheet/AppBottomSheet';
import { BUILD_VERSION, IS_DEV, PRIVACY_POLICY_URL } from '@/env';
import { getFCMTokenAndSendToServer } from '@/firebase/fcmService';
import useRenderLog from '@/hooks/useRenderLog';
import i18n, { changeAppLanguage } from '@/i18n/i18n';
import { DEFAULT_RATIONALE_CONFIGS, showPermissionRationale } from '@/libs/permissions';
import NavigationService from '@/navigation/NavigationService';
import { GlobalLoading } from '@/store/useLoadingStore';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { s, vs } from '@/theme/Responsive';
import { useStyles } from '@/theme/useStyles';
import { BentoCard } from './components/BentoCard';
import createStyles from './HomeScreen.styles';

const HomeScreen = () => {
  useRenderLog('HomeScreen');
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const secretTapCountRef = useRef(0);
  const secretTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [triggerCrash, setTriggerCrash] = useState(false);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [sheetUiThread, setSheetUiThread] = useState(true);
  const [sheetHaptic, setSheetHaptic] = useState(true);
  const [sheetSnapMode, setSheetSnapMode] = useState<'48%' | '78%' | '120 FPS'>('48%');

  const showToast = useAlertStore(state => state.showToast);
  const showAlert = useAlertStore(state => state.showAlert);
  const mode = useThemeStore(state => state.mode);
  const themePreference = useThemeStore(state => state.themePreference);
  const setThemePreference = useThemeStore(state => state.setThemePreference);
  const theme = ThemeTokens[mode] || ThemeTokens.light;

  useEffect(() => {
    getFCMTokenAndSendToServer();
    return () => {
      if (secretTapTimerRef.current) {
        clearTimeout(secretTapTimerRef.current);
      }
    };
  }, []);

  // @module:component-gallery:start
  const handleNavigateToGallery = useCallback(() => {
    NavigationService.navigate('ComponentGalleryScreen');
  }, []);
  // @module:component-gallery:end

  // @module:social-feed:start
  const handleNavigateToDetail = useCallback(() => {
    NavigationService.navigate('DetailScreen', { productId: 123 });
  }, []);
  // @module:social-feed:end

  // @module:network-simulator:start
  const handleNavigateToNetworkSimulator = useCallback(() => {
    NavigationService.navigate('NetworkSimulatorScreen');
  }, []);
  // @module:network-simulator:end

  const handleNavigateToSettings = useCallback(() => {
    NavigationService.navigate('SettingsScreen');
  }, []);

  // @module:chat:start
  const handleNavigateToChatDemo = useCallback(() => {
    NavigationService.navigate('ChatDemoScreen');
  }, []);

  const handleNavigateToChatSimulator = useCallback(() => {
    NavigationService.navigate('ChatSimulatorScreen');
  }, []);
  // @module:chat:end

  // @module:otp:start
  const handleNavigateToOtp = useCallback(() => {
    NavigationService.navigate('OtpDemoScreen');
  }, []);
  // @module:otp:end

  // @module:swipeable:start
  const handleNavigateToSwipeable = useCallback(() => {
    NavigationService.navigate('SwipeableScreen');
  }, []);
  // @module:swipeable:end

  // @module:register-form:start
  const goToRegister = useCallback(() => {
    NavigationService.navigate('RegisterScreen');
  }, []);
  // @module:register-form:end

  const handleNavigateToLogin = useCallback(() => {
    NavigationService.navigate('LoginScreen');
  }, []);

  // @module:camera:start
  const handleNavigateToCamera = useCallback(() => {
    NavigationService.navigate('CameraScreen');
  }, []);

  const handleNavigateToVideoPlayer = useCallback(() => {
    NavigationService.navigate('VideoScreen', {
      videoURL: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    });
  }, []);
  // @module:camera:end

  // @module:qr-scan:start
  const handleNavigateToQrScanScreen = useCallback(() => {
    NavigationService.navigate('QrScanScreen');
  }, []);
  // @module:qr-scan:end

  const handleOpenWebView = useCallback(() => {
    NavigationService.navigate('WebViewScreen', {
      url: 'https://reactnative.dev',
      title: t('home.features.webview.title'),
    });
  }, [t]);

  // @module:map:start
  const handleOpenMap = useCallback(() => {
    NavigationService.navigate('MapScreen');
  }, []);
  // @module:map:end

  const showModal = useCallback(() => {
    NavigationService.navigate('MyModalScreen');
  }, []);

  const handleNavigateToFlightRecorder = useCallback(() => {
    NavigationService.navigate('FlightRecorderScreen');
  }, []);

  const handleSecretVersionTap = useCallback(() => {
    secretTapCountRef.current += 1;
    if (secretTapTimerRef.current) {
      clearTimeout(secretTapTimerRef.current);
    }
    if (secretTapCountRef.current >= 5) {
      secretTapCountRef.current = 0;
      NavigationService.navigate('FlightRecorderScreen');
      return;
    }
    secretTapTimerRef.current = setTimeout(() => {
      secretTapCountRef.current = 0;
    }, 3000);
  }, []);

  const handleShowLoading = useCallback(() => {
    GlobalLoading.show(t('home.actions.saving_data'));
    setTimeout(() => {
      GlobalLoading.hide();
    }, 2000);
  }, [t]);

  const handleShowAlert = useCallback(() => {
    showAlert({
      title: t('home.actions.delete_chat_title'),
      content: t('home.actions.delete_chat_confirm'),
      buttons: [
        { text: t('common.cancel'), style: 'cancel', onPress: () => {} },
        {
          text: t('home.actions.delete_now'),
          style: 'destructive',
          onPress: () => showToast(t('home.actions.deleted_success'), 'success'),
        },
      ],
    });
  }, [showAlert, showToast, t]);

  const handleChangeLanguage = useCallback(() => {
    const newLang = i18n.language === 'en' ? 'vi' : 'en';
    changeAppLanguage(newLang);
    showToast(
      newLang === 'en' ? t('home.actions.switched_to_en') : t('home.actions.switched_to_vi'),
      'success',
    );
  }, [showToast, t]);

  const handleToggleTheme = useCallback(() => {
    let nextPref: 'light' | 'dark' | 'system';
    let message: string;
    if (themePreference === 'light') {
      nextPref = 'dark';
      message = 'Đã chuyển sang Chế độ Tối';
    } else if (themePreference === 'dark') {
      nextPref = 'system';
      message = 'Đã chuyển sang Chế độ Tự động theo Hệ thống';
    } else {
      nextPref = 'light';
      message = 'Đã chuyển sang Chế độ Sáng';
    }
    setThemePreference(nextPref);
    showToast(message, 'success');
  }, [themePreference, setThemePreference, showToast]);

  const handleShowToast = useCallback(() => {
    showToast(t('home.actions.welcome_back'), 'success');
  }, [showToast, t]);

  const handleTriggerCrash = useCallback(() => {
    setTriggerCrash(true);
  }, []);

  const handleTestPermission = useCallback(() => {
    showPermissionRationale(DEFAULT_RATIONALE_CONFIGS.camera, () => {
      showToast('Đã được người dùng phê duyệt quyền Camera!', 'success');
    });
  }, [showToast]);

  const handleOpenPrivacyPolicy = useCallback(() => {
    NavigationService.navigate('WebViewScreen', {
      url: PRIVACY_POLICY_URL,
      title: t('common.privacy_policy'),
    });
  }, [t]);

  const handleOpenBottomSheet = useCallback(() => {
    setIsSheetOpen(true);
  }, []);

  const handleCloseBottomSheet = useCallback(() => {
    setIsSheetOpen(false);
  }, []);

  const handleConfirmBottomSheet = useCallback(() => {
    setIsSheetOpen(false);
    showToast(
      `AppBottomSheet • ${sheetSnapMode} • UI Thread: ${sheetUiThread ? 'ON' : 'OFF'}`,
      'success',
    );
  }, [sheetSnapMode, sheetUiThread, showToast]);

  const displayVersion = Application.nativeApplicationVersion || BUILD_VERSION;
  const headerPaddingStyle = useMemo(() => ({ paddingTop: insets.top + vs(8) }), [insets.top]);

  if (triggerCrash) {
    throw new Error('Test crash kích nổ bởi Error Boundary trong HomeScreen!');
  }

  return (
    <AppScreen edges={[]} backgroundColor={theme.background}>
      <View style={styles.root}>
        {/* Modern Minimalist Header */}
        <View style={[styles.headerContainer, headerPaddingStyle]}>
          <View style={styles.headerLeft}>
            <View style={styles.headerBrandRow}>
              <Text style={styles.headerTitle}>Best Performance</Text>
              <View style={styles.liveBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>Ready</Text>
              </View>
            </View>
            <Text style={styles.headerSubtitle}>React Native 0.88+ • New Architecture</Text>
          </View>

          <View style={styles.headerActions}>
            <AppPress
              onPress={handleChangeLanguage}
              style={styles.actionButton}
              rippleColor={theme.primary + '33'}>
              <Text style={styles.actionButtonText}>{i18n.language === 'en' ? 'EN' : 'VI'}</Text>
            </AppPress>

            <AppPress
              onPress={handleToggleTheme}
              style={styles.themeActionButton}
              rippleColor={theme.primary + '33'}>
              <AppIcons.IconTheme width={s(15)} height={s(15)} fill={theme.text} />
              <Text style={styles.themeBadgeText}>
                {themePreference === 'system'
                  ? 'AUTO'
                  : themePreference === 'dark'
                  ? 'DARK'
                  : 'LIGHT'}
              </Text>
            </AppPress>
          </View>
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.scrollview}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}>
          {/* Tech Specs & Architecture Bar */}
          <View style={styles.specsContainer}>
            <View style={styles.specItem}>
              <Text style={styles.specValue}>0.88+</Text>
              <Text style={styles.specLabel}>Fabric</Text>
            </View>
            <View style={styles.specDivider} />
            <View style={styles.specItem}>
              <Text style={styles.specValue}>Reanimated 4</Text>
              <Text style={styles.specLabel}>Worklets</Text>
            </View>
            <View style={styles.specDivider} />
            <View style={styles.specItem}>
              <Text style={styles.specValue}>Zustand 5</Text>
              <Text style={styles.specLabel}>Granular</Text>
            </View>
            <View style={styles.specDivider} />
            <View style={styles.specItem}>
              <Text style={styles.specValue}>FlashList 2</Text>
              <Text style={styles.specLabel}>120 FPS</Text>
            </View>
          </View>

          {/* 1. Featured & Core Highlights (Top Rank) */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('home.categories.featured')}</Text>
            </View>
            <View style={styles.grid}>
              {/* @module:component-gallery:start */}
              <BentoCard
                title={t('home.features.gallery.title')}
                subtitle={t('home.features.gallery.subtitle')}
                icon={AppIcons.IconMore}
                badge="35+ UI"
                color={theme.mode === 'light' ? '#EC4899' : '#F472B6'}
                onPress={handleNavigateToGallery}
              />
              {/* @module:component-gallery:end */}
              {/* @module:social-feed:start */}
              <BentoCard
                title={t('home.features.social_feed.title')}
                subtitle={t('home.features.social_feed.subtitle')}
                icon={AppIcons.IconSocial}
                badge="120 FPS"
                color={theme.mode === 'light' ? '#6366F1' : '#818CF8'}
                onPress={handleNavigateToDetail}
              />
              {/* @module:social-feed:end */}
              {/* @module:network-simulator:start */}
              <BentoCard
                title={t('home.features.network.title')}
                subtitle={t('home.features.network.subtitle')}
                icon={AppIcons.IconNetwork}
                badge="DevTools"
                color={theme.mode === 'light' ? '#0EA5E9' : '#38BDF8'}
                onPress={handleNavigateToNetworkSimulator}
              />
              {/* @module:network-simulator:end */}
              <BentoCard
                title={t('home.features.settings.title')}
                subtitle={t('home.features.settings.subtitle')}
                icon={AppIcons.IconTheme}
                badge="Core App"
                color={theme.mode === 'light' ? '#14B8A6' : '#2DD4BF'}
                onPress={handleNavigateToSettings}
              />
            </View>
          </View>

          {/* 2. High Performance & Business Demos */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('home.categories.performance')}</Text>
            </View>
            <View style={styles.grid}>
              {/* @module:chat:start */}
              <BentoCard
                title={t('home.features.chat_demo.title')}
                subtitle={t('home.features.chat_demo.subtitle')}
                icon={AppIcons.IconComment}
                badge="Realtime"
                color={theme.mode === 'light' ? '#0EA5E9' : '#38BDF8'}
                onPress={handleNavigateToChatDemo}
              />
              <BentoCard
                title={t('home.features.chat_simulator.title')}
                subtitle={t('home.features.chat_simulator.subtitle')}
                icon={AppIcons.IconComment}
                badge="Queue"
                color={theme.mode === 'light' ? '#2563EB' : '#60A5FA'}
                onPress={handleNavigateToChatSimulator}
              />
              {/* @module:chat:end */}
              {/* @module:otp:start */}
              <BentoCard
                title={t('home.features.otp.title')}
                subtitle={t('home.features.otp.subtitle')}
                icon={AppIcons.IconRegister}
                badge="4 Styles"
                color={theme.mode === 'light' ? '#4F46E5' : '#818CF8'}
                onPress={handleNavigateToOtp}
              />
              {/* @module:otp:end */}
              {/* @module:swipeable:start */}
              <BentoCard
                title={t('home.features.swipe.title')}
                subtitle={t('home.features.swipe.subtitle')}
                icon={AppIcons.IconMore}
                badge="Gesture"
                color={theme.mode === 'light' ? '#8B5CF6' : '#A78BFA'}
                onPress={handleNavigateToSwipeable}
              />
              {/* @module:swipeable:end */}
              {/* @module:register-form:start */}
              <BentoCard
                title={t('home.features.register.title')}
                subtitle={t('home.features.register.subtitle')}
                icon={AppIcons.IconRegister}
                badge="Zod Form"
                color={theme.mode === 'light' ? '#EC4899' : '#F472B6'}
                onPress={goToRegister}
              />
              {/* @module:register-form:end */}
              <BentoCard
                title={t('home.features.auth.title')}
                subtitle={t('home.features.auth.subtitle')}
                icon={AppIcons.IconVerified}
                badge="AES Vault"
                color={theme.mode === 'light' ? '#6366F1' : '#818CF8'}
                onPress={handleNavigateToLogin}
              />
            </View>
          </View>

          {/* 3. Native, Hardware & Media */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('home.categories.hardware')}</Text>
            </View>
            <View style={styles.grid}>
              {/* @module:camera:start */}
              <BentoCard
                title={t('home.features.camera.title')}
                subtitle={t('home.features.camera.subtitle')}
                icon={AppIcons.IconCamera}
                badge="Expo Cam"
                color={theme.mode === 'light' ? '#F43F5E' : '#FB7185'}
                onPress={handleNavigateToCamera}
              />
              <BentoCard
                title={t('home.features.video.title')}
                subtitle={t('home.features.video.subtitle')}
                icon={AppIcons.IconCamera}
                badge="Nitro v7"
                color={theme.mode === 'light' ? '#7C3AED' : '#A78BFA'}
                onPress={handleNavigateToVideoPlayer}
              />
              {/* @module:camera:end */}
              {/* @module:qr-scan:start */}
              <BentoCard
                title={t('home.features.qr.title')}
                subtitle={t('home.features.qr.subtitle')}
                icon={AppIcons.IconCamera}
                badge="Scanner"
                color={theme.mode === 'light' ? '#06B6D4' : '#22D3EE'}
                onPress={handleNavigateToQrScanScreen}
              />
              {/* @module:qr-scan:end */}
              <BentoCard
                title={t('home.features.webview.title')}
                subtitle={t('home.features.webview.subtitle')}
                icon={AppIcons.IconNetwork}
                badge="WebView"
                color={theme.mode === 'light' ? '#0284C7' : '#38BDF8'}
                onPress={handleOpenWebView}
              />
              {/* @module:map:start */}
              <BentoCard
                title={t('home.features.map.title')}
                subtitle={t('home.features.map.subtitle')}
                icon={AppIcons.IconNetwork}
                badge="Free Map"
                color={theme.mode === 'light' ? '#16A34A' : '#4ADE80'}
                onPress={handleOpenMap}
              />
              {/* @module:map:end */}
            </View>
          </View>

          {/* 4. Feedback, Modals & Recovery */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('home.categories.uikit')}</Text>
            </View>
            <View style={styles.grid}>
              <BentoCard
                title={t('home.features.modal.title')}
                subtitle={t('home.features.modal.subtitle')}
                icon={AppIcons.IconModal}
                badge="Sheet"
                color={theme.mode === 'light' ? '#A855F7' : '#C084FC'}
                onPress={showModal}
              />
              <BentoCard
                title={t('home.features.bottom_sheet.title')}
                subtitle={t('home.features.bottom_sheet.subtitle')}
                icon={AppIcons.IconModal}
                badge="120 FPS"
                color={theme.mode === 'light' ? '#7C3AED' : '#A78BFA'}
                onPress={handleOpenBottomSheet}
              />
              <BentoCard
                title={t('home.features.alert.title')}
                subtitle={t('home.features.alert.subtitle')}
                icon={AppIcons.IconAlert}
                badge="Alert"
                color={theme.mode === 'light' ? '#F59E0B' : '#FBBF24'}
                onPress={handleShowAlert}
              />
              <BentoCard
                title={t('home.features.notification.title')}
                subtitle={t('home.features.notification.subtitle')}
                icon={AppIcons.IconNotification}
                badge="Toast"
                color={theme.mode === 'light' ? '#3B82F6' : '#60A5FA'}
                onPress={handleShowToast}
              />
              <BentoCard
                title={t('home.features.loading.title')}
                subtitle={t('home.features.loading.subtitle')}
                icon={AppIcons.IconLoading}
                badge="Loading"
                color={theme.mode === 'light' ? '#10B981' : '#34D399'}
                onPress={handleShowLoading}
              />
              <BentoCard
                title={t('home.features.permission.title')}
                subtitle={t('home.features.permission.subtitle')}
                icon={AppIcons.IconNotification}
                badge="Rationale"
                color={theme.mode === 'light' ? '#10B981' : '#34D399'}
                onPress={handleTestPermission}
              />
              {__DEV__ || IS_DEV ? (
                <BentoCard
                  title={t('home.features.flight_recorder.title')}
                  subtitle={t('home.features.flight_recorder.subtitle')}
                  icon={AppIcons.IconLoading}
                  badge="Crash Logs"
                  color={theme.mode === 'light' ? '#059669' : '#34D399'}
                  onPress={handleNavigateToFlightRecorder}
                />
              ) : null}
              {__DEV__ || IS_DEV ? (
                <BentoCard
                  title={t('home.features.error_boundary.title')}
                  subtitle={t('home.features.error_boundary.subtitle')}
                  icon={AppIcons.IconAlert}
                  badge="Recovery"
                  color={theme.mode === 'light' ? '#EF4444' : '#F87171'}
                  onPress={handleTriggerCrash}
                />
              ) : null}
            </View>
          </View>

          {/* Footer Info (5-tap opens Flight Recorder even in Production) */}
          <View style={styles.footerInfo}>
            <Pressable onPress={handleSecretVersionTap}>
              <Text style={styles.footerText}>
                {t('common.version', { version: displayVersion })}
              </Text>
            </Pressable>
            <Pressable onPress={handleOpenPrivacyPolicy} style={styles.privacyLinkButton}>
              <Text style={styles.privacyLinkText}>{t('common.privacy_policy')}</Text>
            </Pressable>
          </View>
        </ScrollView>

        <AppBottomSheet
          visible={isSheetOpen}
          onClose={handleCloseBottomSheet}
          title="AppBottomSheet & Core Atoms"
          subtitle="Kéo thanh trên để chuyển Snap Point (48% / 78%) hoặc kéo xuống đóng"
          snapPoints={[0.48, 0.78]}>
          <View style={styles.sheetContent}>
            <View style={styles.sheetProfileCard}>
              <AppAvatar name="RN Template" size="md" status="online" />
              <View style={styles.sheetProfileMeta}>
                <AppText variant="body" weight="bold">
                  Best Performance Kit
                </AppText>
                <AppText variant="caption" color="secondary">
                  AppAvatar + AppSwitch + AppCheckbox + AppTag
                </AppText>
              </View>
              <AppTag label="v2 Core" size="sm" tone="success" variant="soft" />
            </View>

            <View style={styles.sheetControlsCard}>
              <AppSwitch
                size="sm"
                value={sheetUiThread}
                onValueChange={setSheetUiThread}
                label="Hoạt ảnh 120 FPS trên UI Thread"
                description="Reanimated 4 + Gesture Handler Pan"
              />
              <AppCheckbox
                size="sm"
                checked={sheetHaptic}
                onChange={setSheetHaptic}
                label="Bật Haptic Feedback đồng bộ trên Atoms"
              />
            </View>

            <View style={styles.sheetTagRow}>
              <AppTag
                label="Snap 48%"
                size="sm"
                selected={sheetSnapMode === '48%'}
                onPress={() => setSheetSnapMode('48%')}
              />
              <AppTag
                label="Snap 78%"
                size="sm"
                tone="primary"
                selected={sheetSnapMode === '78%'}
                onPress={() => setSheetSnapMode('78%')}
              />
              <AppTag
                label="120 FPS"
                size="sm"
                tone="success"
                selected={sheetSnapMode === '120 FPS'}
                onPress={() => setSheetSnapMode('120 FPS')}
              />
            </View>

            <AppButton size="md" depth={4} color={theme.primary} onPress={handleConfirmBottomSheet}>
              Xác nhận & Đóng AppBottomSheet
            </AppButton>
          </View>
        </AppBottomSheet>
      </View>
    </AppScreen>
  );
};

export default React.memo(HomeScreen);
