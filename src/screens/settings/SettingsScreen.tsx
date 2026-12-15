import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import * as Application from 'expo-application';
import { Directory, Paths } from 'expo-file-system';
import { Image as ExpoImage } from 'expo-image';
import * as LocalAuthentication from 'expo-local-authentication';
import { useTranslation } from 'react-i18next';
import { clearVideoCacheAsync, getVideoCacheSizeAsync } from 'react-native-video';
import { toast } from '@/components/ui/alert/useAlertStore';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppPress from '@/components/ui/appPress/AppPress';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppSwitch from '@/components/ui/appSwitch/AppSwitch';
import AppText from '@/components/ui/appText/AppText';
import { BUILD_VERSION, PRIVACY_POLICY_URL } from '@/env';
import i18n, { changeAppLanguage } from '@/i18n/i18n';
import NavigationService from '@/navigation/NavigationService';
import { secureStorage } from '@/storage/mmkv';
import { type ThemePreference, useThemeStore } from '@/store/useThemeStore';
import { useDevOverlayStore } from '@/store/useDevOverlayStore';
import { ThemeTokens } from '@/theme/Colors';
import { useStyles } from '@/theme/useStyles';
import { hapticFeedback } from '@/utils/haptics';
import { DownloadManagerCard } from './components/DownloadManagerCard';
import { createSettingsStyles } from './SettingsScreen.styles';

const BIOMETRIC_LOCK_KEY = 'app.security.biometric_enabled';

const formatBytes = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const getDownloadDirSize = (): number => {
  try {
    const dir = new Directory(Paths.cache, 'app-downloads');
    if (!dir.exists) return 0;
    return dir.info().size ?? 0;
  } catch {
    return 0;
  }
};

const SettingsScreen = memo(() => {
  const { t } = useTranslation();
  const styles = useStyles(createSettingsStyles);
  const mode = useThemeStore(state => state.mode);
  const themePreference = useThemeStore(state => state.themePreference);
  const setThemePreference = useThemeStore(state => state.setThemePreference);
  const showFpsHud = useDevOverlayStore(state => state.fpsHud);
  const showThemeSwitch = useDevOverlayStore(state => state.themeSwitch);
  const showCrashButton = useDevOverlayStore(state => state.crashButton);
  const showNetworkButton = useDevOverlayStore(state => state.networkButton);
  const autoHideOnFullScreens = useDevOverlayStore(state => state.autoHideOnFullScreens);
  const setOverlayVisible = useDevOverlayStore(state => state.setOverlayVisible);
  const setAutoHideOnFullScreens = useDevOverlayStore(state => state.setAutoHideOnFullScreens);
  const theme = ThemeTokens[mode] || ThemeTokens.light;

  const [biometricEnabled, setBiometricEnabled] = useState<boolean>(
    () => secureStorage.getBoolean(BIOMETRIC_LOCK_KEY) ?? false,
  );
  const [biometricLabel, setBiometricLabel] = useState<string>(t('settings.bio_checking'));
  const [diskFreeBytes, setDiskFreeBytes] = useState(0);
  const [diskTotalBytes, setDiskTotalBytes] = useState(0);
  const [videoCacheBytes, setVideoCacheBytes] = useState(0);
  const [downloadCacheBytes, setDownloadCacheBytes] = useState(0);

  const refreshStorageStats = useCallback(async () => {
    try {
      setDiskFreeBytes(Paths.availableDiskSpace);
      setDiskTotalBytes(Paths.totalDiskSpace);
      setDownloadCacheBytes(getDownloadDirSize());
    } catch {
      // Ignore on unsupported targets
    }
    try {
      const videoBytes = await getVideoCacheSizeAsync();
      setVideoCacheBytes(videoBytes);
    } catch {
      setVideoCacheBytes(0);
    }
  }, []);

  const checkBiometricHardware = useCallback(async () => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!hasHardware) {
        setBiometricLabel(t('settings.bio_unavailable'));
        return;
      }
      if (!enrolled) {
        setBiometricLabel(t('settings.bio_not_enrolled'));
        return;
      }
      const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
      const label = types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)
        ? 'Face ID'
        : t('settings.bio_fingerprint');
      setBiometricLabel(t('settings.bio_ready', { type: label }));
    } catch {
      setBiometricLabel(t('settings.bio_unavailable'));
    }
  }, [t]);

  useEffect(() => {
    void refreshStorageStats();
    void checkBiometricHardware();
  }, [refreshStorageStats, checkBiometricHardware]);

  const handleToggleBiometric = useCallback(
    async (nextValue: boolean) => {
      if (!nextValue) {
        secureStorage.setBoolean(BIOMETRIC_LOCK_KEY, false);
        setBiometricEnabled(false);
        hapticFeedback.light();
        toast.success(t('settings.bio_disabled'));
        return;
      }

      try {
        const result = await LocalAuthentication.authenticateAsync({
          promptMessage: t('settings.bio_prompt'),
          cancelLabel: t('common.cancel'),
        });
        if (result.success) {
          secureStorage.setBoolean(BIOMETRIC_LOCK_KEY, true);
          setBiometricEnabled(true);
          hapticFeedback.success();
          toast.success(t('settings.bio_enabled'));
        } else {
          hapticFeedback.warning();
        }
      } catch {
        hapticFeedback.error();
        toast.error(t('settings.bio_failed'));
      }
    },
    [t],
  );

  const handleChangeTheme = useCallback(
    (pref: ThemePreference) => {
      hapticFeedback.selection();
      setThemePreference(pref);
    },
    [setThemePreference],
  );

  const handleChangeLang = useCallback((lang: 'vi' | 'en') => {
    hapticFeedback.selection();
    changeAppLanguage(lang);
  }, []);

  const handleClearImageCache = useCallback(async () => {
    try {
      await ExpoImage.clearDiskCache();
      await ExpoImage.clearMemoryCache();
      hapticFeedback.success();
      toast.success(t('settings.cleared_image_cache'));
    } catch {
      toast.error(t('settings.cache_clear_error'));
    }
  }, [t]);

  const handleClearVideoCache = useCallback(async () => {
    try {
      await clearVideoCacheAsync();
      await refreshStorageStats();
      hapticFeedback.success();
      toast.success(t('settings.cleared_video_cache'));
    } catch {
      toast.error(t('settings.cache_clear_error'));
    }
  }, [refreshStorageStats, t]);

  const handleClearDownloads = useCallback(async () => {
    try {
      const dir = new Directory(Paths.cache, 'app-downloads');
      if (dir.exists) {
        dir.delete();
      }
      await refreshStorageStats();
      hapticFeedback.success();
      toast.success(t('settings.cleared_downloads'));
    } catch {
      toast.error(t('settings.cache_clear_error'));
    }
  }, [refreshStorageStats, t]);

  const handleOpenPrivacyPolicy = useCallback(() => {
    NavigationService.navigate('WebViewScreen', {
      url: PRIVACY_POLICY_URL,
      title: t('common.privacy_policy'),
    });
  }, [t]);

  const handleOpenDocs = useCallback(() => {
    NavigationService.navigate('WebViewScreen', {
      url: 'https://reactnative.dev',
      title: t('settings.tech_docs'),
    });
  }, [t]);

  const themeOptions: { key: ThemePreference; label: string }[] = useMemo(
    () => [
      { key: 'light', label: t('settings.theme_light') },
      { key: 'dark', label: t('settings.theme_dark') },
      { key: 'system', label: t('settings.theme_auto') },
    ],
    [t],
  );

  const appVersionDisplay = useMemo(() => {
    const version = Application.nativeApplicationVersion || BUILD_VERSION;
    const build = Application.nativeBuildVersion || '1';
    return `v${version} (${build})`;
  }, []);

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.root}>
        <AppHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          {/* 1. Appearance & Language */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('settings.sec_preferences')}</Text>
            <View style={styles.card}>
              <View style={[styles.blockPadding, styles.rowDivider]}>
                <AppText variant="bodySm" weight="semibold">
                  {t('settings.theme_label')}
                </AppText>
                <View style={styles.segmentRow}>
                  {themeOptions.map(opt => {
                    const active = themePreference === opt.key;
                    return (
                      <AppPress
                        key={opt.key}
                        disableAnimation
                        onPress={() => handleChangeTheme(opt.key)}
                        style={[styles.segmentBtn, active && styles.segmentBtnActive]}>
                        <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                          {opt.label}
                        </Text>
                      </AppPress>
                    );
                  })}
                </View>
              </View>

              <View style={styles.blockPadding}>
                <AppText variant="bodySm" weight="semibold">
                  {t('settings.language_label')}
                </AppText>
                <View style={styles.segmentRow}>
                  <AppPress
                    disableAnimation
                    onPress={() => handleChangeLang('vi')}
                    style={[styles.segmentBtn, i18n.language === 'vi' && styles.segmentBtnActive]}>
                    <Text
                      style={[
                        styles.segmentText,
                        i18n.language === 'vi' && styles.segmentTextActive,
                      ]}>
                      Tiếng Việt
                    </Text>
                  </AppPress>
                  <AppPress
                    disableAnimation
                    onPress={() => handleChangeLang('en')}
                    style={[styles.segmentBtn, i18n.language === 'en' && styles.segmentBtnActive]}>
                    <Text
                      style={[
                        styles.segmentText,
                        i18n.language === 'en' && styles.segmentTextActive,
                      ]}>
                      English
                    </Text>
                  </AppPress>
                </View>
              </View>
            </View>
          </View>

          {/* 2. Security */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('settings.sec_security')}</Text>
            <View style={styles.card}>
              <View style={styles.rowItem}>
                <View style={styles.rowLeft}>
                  <AppText variant="body" weight="semibold">
                    {t('settings.biometric_lock')}
                  </AppText>
                  <AppText variant="caption" color="secondary">
                    {biometricLabel}
                  </AppText>
                </View>
                <AppSwitch
                  size="sm"
                  haptic={false}
                  value={biometricEnabled}
                  onValueChange={handleToggleBiometric}
                />
              </View>
            </View>
          </View>

          {/* 3. Floating Overlays & DevTools */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('settings.sec_overlays')}</Text>
            <View style={styles.card}>
              <View style={[styles.rowItem, styles.rowDivider]}>
                <View style={styles.rowLeft}>
                  <AppText variant="body" weight="semibold">
                    {t('settings.overlay_auto_hide')}
                  </AppText>
                  <AppText variant="caption" color="secondary">
                    {t('settings.overlay_auto_hide_desc')}
                  </AppText>
                </View>
                <AppSwitch
                  size="sm"
                  value={autoHideOnFullScreens}
                  onValueChange={setAutoHideOnFullScreens}
                />
              </View>

              <View style={[styles.rowItem, styles.rowDivider]}>
                <AppText variant="bodySm" weight="semibold">
                  {t('settings.overlay_theme')}
                </AppText>
                <AppSwitch
                  size="sm"
                  value={showThemeSwitch}
                  onValueChange={v => setOverlayVisible('themeSwitch', v)}
                />
              </View>

              <View style={[styles.rowItem, styles.rowDivider]}>
                <AppText variant="bodySm" weight="semibold">
                  {t('settings.overlay_fps')}
                </AppText>
                <AppSwitch
                  size="sm"
                  value={showFpsHud}
                  onValueChange={v => setOverlayVisible('fpsHud', v)}
                />
              </View>

              <View style={[styles.rowItem, styles.rowDivider]}>
                <AppText variant="bodySm" weight="semibold">
                  {t('settings.overlay_network')}
                </AppText>
                <AppSwitch
                  size="sm"
                  value={showNetworkButton}
                  onValueChange={v => setOverlayVisible('networkButton', v)}
                />
              </View>

              <View style={styles.rowItem}>
                <AppText variant="bodySm" weight="semibold">
                  {t('settings.overlay_crash')}
                </AppText>
                <AppSwitch
                  size="sm"
                  value={showCrashButton}
                  onValueChange={v => setOverlayVisible('crashButton', v)}
                />
              </View>
            </View>
          </View>

          {/* 4. Offline Downloads & Storage */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('settings.sec_storage')}</Text>
            <View style={styles.card}>
              <View style={styles.rowDivider}>
                <DownloadManagerCard onStorageChanged={refreshStorageStats} />
              </View>

              <View style={[styles.rowItem, styles.rowDivider]}>
                <AppText variant="bodySm" weight="semibold">
                  {t('settings.disk_free')}
                </AppText>
                <Text style={styles.rowRightText}>
                  {formatBytes(diskFreeBytes)} / {formatBytes(diskTotalBytes)}
                </Text>
              </View>

              <View style={[styles.rowItem, styles.rowDivider]}>
                <AppText variant="bodySm" weight="semibold">
                  {t('settings.media_cache')}
                </AppText>
                <Text style={styles.rowRightText}>
                  Video {formatBytes(videoCacheBytes)} • Files {formatBytes(downloadCacheBytes)}
                </Text>
              </View>

              <View style={styles.blockPadding}>
                <View style={styles.actionRow}>
                  <AppPress onPress={handleClearImageCache} style={styles.outlinePill} haptic>
                    <Text style={styles.outlinePillText} numberOfLines={1}>
                      {t('settings.clear_image_cache')}
                    </Text>
                  </AppPress>
                  <AppPress onPress={handleClearVideoCache} style={styles.outlinePill} haptic>
                    <Text style={styles.outlinePillText} numberOfLines={1}>
                      {t('settings.clear_video_cache')}
                    </Text>
                  </AppPress>
                  <AppPress onPress={handleClearDownloads} style={styles.outlinePill} haptic>
                    <Text style={styles.outlinePillText} numberOfLines={1}>
                      {t('settings.clear_downloads')}
                    </Text>
                  </AppPress>
                </View>
              </View>
            </View>
          </View>

          {/* 4. Legal & App Info */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('settings.sec_about')}</Text>
            <View style={styles.card}>
              <AppPress
                disableAnimation
                haptic
                onPress={handleOpenPrivacyPolicy}
                style={[styles.rowItem, styles.rowDivider]}>
                <View style={styles.rowLeft}>
                  <AppText variant="body" weight="semibold">
                    {t('common.privacy_policy')}
                  </AppText>
                </View>
                <Text style={styles.chevronText}>›</Text>
              </AppPress>

              <AppPress
                disableAnimation
                haptic
                onPress={handleOpenDocs}
                style={[styles.rowItem, styles.rowDivider]}>
                <View style={styles.rowLeft}>
                  <AppText variant="body" weight="semibold">
                    {t('settings.tech_docs')}
                  </AppText>
                </View>
                <Text style={styles.chevronText}>›</Text>
              </AppPress>

              <View style={styles.rowItem}>
                <View style={styles.rowLeft}>
                  <AppText variant="body" weight="semibold">
                    {t('settings.version_label')}
                  </AppText>
                  <AppText variant="caption" color="secondary">
                    {Application.applicationId || 'com.tuanos.tuancore'}
                  </AppText>
                </View>
                <Text style={styles.rowRightText}>{appVersionDisplay}</Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </View>
    </AppScreen>
  );
});

SettingsScreen.displayName = 'SettingsScreen';

export default SettingsScreen;
