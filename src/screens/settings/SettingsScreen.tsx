import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import * as Application from 'expo-application';
import { useTranslation } from 'react-i18next';
import { toast } from '@/components/ui/alert/useAlertStore';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppIcon from '@/components/ui/appIcon/AppIcon';
import AppPress from '@/components/ui/appPress/AppPress';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppSwitch from '@/components/ui/appSwitch/AppSwitch';
import AppTag from '@/components/ui/appTag/AppTag';
import AppText from '@/components/ui/appText/AppText';
import { BASE_URL, BUILD_VERSION, ENV, IS_DEV, PRIVACY_POLICY_URL } from '@/env';
import i18n, { changeAppLanguage } from '@/i18n/i18n';
import NavigationService from '@/navigation/NavigationService';
import { useAuthStore } from '@/store/useAuthStore';
import { useDevOverlayStore } from '@/store/useDevOverlayStore';
import { type ThemePreference, useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { ms, useResponsive } from '@/theme/Responsive';
import { useStyles } from '@/theme/useStyles';
import { hapticFeedback } from '@/utils/haptics';
import {
  authenticateBiometric,
  BIOMETRIC_ENABLED_KEY,
  clearBiometricCredentials,
  getBiometricCapability,
  getSavedBiometricCredentials,
  isBiometricEnabled,
  saveBiometricCredentials,
} from '@/features/auth';
import { secureStorage } from '@/storage/mmkv';
import { useGuestOrderStore } from '@/features/guest';
import { createSettingsStyles } from './SettingsScreen.styles';

const SettingsScreen = memo(() => {
  const { t } = useTranslation();
  const styles = useStyles(createSettingsStyles);
  const { isTablet, isTabletLandscape } = useResponsive();
  const mode = useThemeStore(state => state.mode);
  const themePreference = useThemeStore(state => state.themePreference);
  const setThemePreference = useThemeStore(state => state.setThemePreference);
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const user = useAuthStore(state => state.user);
  const boundTable = useGuestOrderStore(state => state.boundTable);
  const unbindTable = useGuestOrderStore(state => state.unbindTable);

  const showFpsHud = useDevOverlayStore(state => state.fpsHud);
  const showNetworkButton = useDevOverlayStore(state => state.networkButton);
  const setOverlayVisible = useDevOverlayStore(state => state.setOverlayVisible);
  const theme = ThemeTokens[mode] || ThemeTokens.light;

  const [biometricEnabled, setBiometricEnabled] = useState<boolean>(() => isBiometricEnabled());
  const [savedUsername, setSavedUsername] = useState<string | null>(
    () => getSavedBiometricCredentials()?.username ?? null,
  );
  const [biometricLabel, setBiometricLabel] = useState<string>(t('settings.bio_checking'));

  const checkBiometricHardware = useCallback(async () => {
    const capability = await getBiometricCapability();
    if (!capability.hasHardware) {
      setBiometricLabel(t('settings.bio_unavailable'));
      return;
    }
    if (!capability.enrolled) {
      setBiometricLabel(t('settings.bio_not_enrolled'));
      return;
    }
    const label = capability.type === 'face' ? 'Face ID' : t('settings.bio_fingerprint');
    setBiometricLabel(t('settings.bio_ready', { type: label }));
  }, [t]);

  useEffect(() => {
    void checkBiometricHardware();
  }, [checkBiometricHardware]);

  const handleToggleBiometric = useCallback(
    async (nextValue: boolean) => {
      if (!nextValue) {
        clearBiometricCredentials();
        setBiometricEnabled(false);
        setSavedUsername(null);
        hapticFeedback.light();
        toast.success(t('settings.bio_disabled'));
        return;
      }

      const verified = await authenticateBiometric(t('settings.bio_prompt'), t('common.cancel'));
      if (verified) {
        const existing = getSavedBiometricCredentials();
        if (existing) {
          saveBiometricCredentials(existing);
          setSavedUsername(existing.username);
        } else {
          secureStorage.setBoolean(BIOMETRIC_ENABLED_KEY, true);
        }
        setBiometricEnabled(true);
        hapticFeedback.success();
        toast.success(existing ? t('settings.bio_enabled') : t('settings.bio_enabled_login_hint'));
      } else {
        hapticFeedback.warning();
        toast.warning(t('settings.bio_failed'));
      }
    },
    [t],
  );

  const handleClearSavedCredentials = useCallback(() => {
    clearBiometricCredentials();
    setBiometricEnabled(false);
    setSavedUsername(null);
    toast.success(t('settings.bio_credentials_cleared'));
  }, [t]);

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

  const handleOpenPrivacyPolicy = useCallback(() => {
    NavigationService.navigate('WebViewScreen', {
      url: PRIVACY_POLICY_URL,
      title: t('common.privacy_policy'),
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

  const switchSize = isTablet ? 'md' : 'sm';

  const preferencesSection = (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{t('settings.sec_preferences')}</Text>
      <View style={styles.card}>
        <View style={[styles.blockPadding, styles.rowDivider]}>
          <AppText variant={isTablet ? 'body' : 'bodySm'} weight="semibold">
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
          <AppText variant={isTablet ? 'body' : 'bodySm'} weight="semibold">
            {t('settings.language_label')}
          </AppText>
          <View style={styles.segmentRow}>
            <AppPress
              disableAnimation
              onPress={() => handleChangeLang('vi')}
              style={[styles.segmentBtn, i18n.language === 'vi' && styles.segmentBtnActive]}>
              <Text
                style={[styles.segmentText, i18n.language === 'vi' && styles.segmentTextActive]}>
                Tiếng Việt
              </Text>
            </AppPress>
            <AppPress
              disableAnimation
              onPress={() => handleChangeLang('en')}
              style={[styles.segmentBtn, i18n.language === 'en' && styles.segmentBtnActive]}>
              <Text
                style={[styles.segmentText, i18n.language === 'en' && styles.segmentTextActive]}>
                English
              </Text>
            </AppPress>
          </View>
        </View>
      </View>
    </View>
  );

  const securitySection = (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{t('settings.sec_security')}</Text>
      <View style={styles.card}>
        <View style={[styles.rowItem, styles.rowDivider]}>
          <View style={styles.rowLeft}>
            <AppText variant="body" weight="semibold">
              {t('settings.biometric_login_label')}
            </AppText>
            <AppText variant={isTablet ? 'bodySm' : 'caption'} color="secondary">
              {biometricLabel}
            </AppText>
          </View>
          <AppSwitch
            size={switchSize}
            haptic={false}
            value={biometricEnabled}
            onValueChange={handleToggleBiometric}
          />
        </View>

        {savedUsername ? (
          <View style={[styles.rowItem, styles.rowDivider]}>
            <View style={styles.rowLeft}>
              <AppText variant={isTablet ? 'body' : 'bodySm'} weight="semibold">
                {t('settings.saved_biometric_account')}
              </AppText>
              <AppText variant={isTablet ? 'bodySm' : 'caption'} color="secondary">
                @{savedUsername}
              </AppText>
            </View>
            <AppTag
              label={t('guest.remove_item')}
              tone="error"
              variant="soft"
              size={isTablet ? 'md' : 'sm'}
              onPress={handleClearSavedCredentials}
            />
          </View>
        ) : null}

        {isAuthenticated && user ? (
          <>
            <AppPress
              disableAnimation
              haptic
              onPress={() => NavigationService.navigate('ProfileScreen')}
              style={[styles.rowItem, styles.rowDivider]}>
              <View style={styles.rowLeft}>
                <AppText variant="body" weight="semibold">
                  {t('auth.profile_title')}
                </AppText>
                <AppText variant={isTablet ? 'bodySm' : 'caption'} color="secondary">
                  {user.fullName} (@{user.username})
                  {user.staffCode
                    ? ` • ${t('restaurant.staff_code_pill', { code: user.staffCode })}`
                    : ''}
                </AppText>
              </View>
              <AppIcon name="chevron-right" size={ms(17)} color={theme.textMuted} />
            </AppPress>

            <AppPress
              disableAnimation
              haptic
              onPress={() => NavigationService.navigate('ChangePasswordScreen')}
              style={styles.rowItem}>
              <AppText variant="body" weight="semibold">
                {t('auth.change_password_title')}
              </AppText>
              <AppIcon name="chevron-right" size={ms(17)} color={theme.textMuted} />
            </AppPress>
          </>
        ) : (
          <AppPress
            disableAnimation
            haptic
            onPress={() => NavigationService.navigate('LoginScreen')}
            style={styles.rowItem}>
            <AppText variant="body" weight="semibold">
              {t('restaurant.staff_login_cta')}
            </AppText>
            <AppIcon name="chevron-right" size={ms(17)} color={theme.textMuted} />
          </AppPress>
        )}
      </View>
    </View>
  );

  const canManageDeviceTable =
    isAuthenticated &&
    (user?.role === 'ADMIN' || user?.role === 'MANAGER' || user?.role === 'WAITER');

  const deviceTableSection = (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{t('settings.sec_kiosk_table')}</Text>
      <View style={styles.card}>
        <View style={[styles.rowItem, styles.rowDivider]}>
          <View style={styles.rowLeft}>
            <AppText variant="body" weight="semibold">
              {t('restaurant.bound_table_label')}
            </AppText>
            <AppText variant={isTablet ? 'bodySm' : 'caption'} color="secondary">
              {boundTable
                ? `[${boundTable.code}] ${boundTable.name} • ${boundTable.area}`
                : t('restaurant.ipad_unbound_title')}
            </AppText>
          </View>
          {boundTable && isAuthenticated && (user?.role === 'ADMIN' || user?.role === 'MANAGER') ? (
            <AppTag
              label={t('table_detail.unbind_short')}
              tone="error"
              variant="soft"
              size={isTablet ? 'md' : 'sm'}
              onPress={() => {
                unbindTable();
                toast.success(t('table_detail.unbound_ipad_success'));
              }}
            />
          ) : null}
        </View>

        <AppPress
          disableAnimation
          haptic
          onPress={() => NavigationService.navigate('DeviceBindScreen')}
          style={[styles.rowItem, canManageDeviceTable && styles.rowDivider]}>
          <AppText variant="body" weight="semibold">
            {t('device_bind.settings_cta')}
          </AppText>
          <AppIcon name="chevron-right" size={ms(17)} color={theme.textMuted} />
        </AppPress>

        {canManageDeviceTable ? (
          <AppPress
            disableAnimation
            haptic
            onPress={() => NavigationService.navigate('TableSelectionScreen')}
            style={styles.rowItem}>
            <AppText variant="body" weight="semibold">
              {t('settings.pick_bound_table_cta')}
            </AppText>
            <AppIcon name="chevron-right" size={ms(17)} color={theme.textMuted} />
          </AppPress>
        ) : null}
      </View>
    </View>
  );

  const aboutSection = (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{t('settings.sec_about')}</Text>
      <View style={styles.card}>
        <View style={[styles.rowItem, styles.rowDivider]}>
          <View style={styles.rowLeft}>
            <AppText variant={isTablet ? 'body' : 'bodySm'} weight="semibold">
              {t('settings.server_url_label')}
            </AppText>
            <AppText variant={isTablet ? 'bodySm' : 'caption'} color="secondary">
              {ENV}
            </AppText>
          </View>
          <Text style={styles.rowRightText} numberOfLines={1}>
            {BASE_URL}
          </Text>
        </View>

        <AppPress
          disableAnimation
          haptic
          onPress={handleOpenPrivacyPolicy}
          style={[styles.rowItem, styles.rowDivider]}>
          <AppText variant="body" weight="semibold">
            {t('common.privacy_policy')}
          </AppText>
          <AppIcon name="chevron-right" size={ms(17)} color={theme.textMuted} />
        </AppPress>

        <View style={styles.rowItem}>
          <View style={styles.rowLeft}>
            <AppText variant="body" weight="semibold">
              {t('settings.version_label')}
            </AppText>
            <AppText variant={isTablet ? 'bodySm' : 'caption'} color="secondary">
              {Application.applicationId || 'com.smartrestaurant.app'}
            </AppText>
          </View>
          <Text style={styles.rowRightText}>{appVersionDisplay}</Text>
        </View>
      </View>
    </View>
  );

  const devToolsSection =
    __DEV__ || IS_DEV ? (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('settings.sec_overlays')}</Text>
        <View style={styles.card}>
          {/* <View style={[styles.rowItem, styles.rowDivider]}>
            <AppText variant={isTablet ? 'body' : 'bodySm'} weight="semibold">
              {t('settings.overlay_theme')}
            </AppText>
            <AppSwitch
              size={switchSize}
              value={showThemeSwitch}
              onValueChange={v => setOverlayVisible('themeSwitch', v)}
            />
          </View> */}

          <View style={[styles.rowItem, styles.rowDivider]}>
            <AppText variant={isTablet ? 'body' : 'bodySm'} weight="semibold">
              {t('settings.overlay_fps')}
            </AppText>
            <AppSwitch
              size={switchSize}
              value={showFpsHud}
              onValueChange={v => setOverlayVisible('fpsHud', v)}
            />
          </View>

          <View style={[styles.rowItem, styles.rowDivider]}>
            <AppText variant={isTablet ? 'body' : 'bodySm'} weight="semibold">
              {t('settings.overlay_network')}
            </AppText>
            <AppSwitch
              size={switchSize}
              value={showNetworkButton}
              onValueChange={v => setOverlayVisible('networkButton', v)}
            />
          </View>

          {/* <View style={[styles.rowItem, styles.rowDivider]}>
            <AppText variant={isTablet ? 'body' : 'bodySm'} weight="semibold">
              {t('settings.overlay_crash')}
            </AppText>
            <AppSwitch
              size={switchSize}
              value={showCrashButton}
              onValueChange={v => setOverlayVisible('crashButton', v)}
            />
          </View> */}

          <AppPress
            disableAnimation
            haptic
            onPress={() => NavigationService.navigate('FlightRecorderScreen')}
            style={styles.rowItem}>
            <AppText variant={isTablet ? 'body' : 'bodySm'} weight="semibold">
              {t('diagnostics.title')}
            </AppText>
            <AppIcon name="chevron-right" size={ms(17)} color={theme.textMuted} />
          </AppPress>
        </View>
      </View>
    ) : null;

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.root}>
        <AppHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />

        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            isTabletLandscape && styles.scrollContentLandscape,
          ]}
          showsVerticalScrollIndicator={false}>
          {isTabletLandscape ? (
            <View style={styles.landscapeGrid}>
              <View style={styles.landscapeColumn}>
                {preferencesSection}
                {securitySection}
                {deviceTableSection}
              </View>
              <View style={styles.landscapeColumn}>
                {aboutSection}
                {devToolsSection}
              </View>
            </View>
          ) : (
            <>
              {preferencesSection}
              {securitySection}
              {deviceTableSection}
              {aboutSection}
              {devToolsSection}
            </>
          )}
        </ScrollView>
      </View>
    </AppScreen>
  );
});

SettingsScreen.displayName = 'SettingsScreen';

export default SettingsScreen;
