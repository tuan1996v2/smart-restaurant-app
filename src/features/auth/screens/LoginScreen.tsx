import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppTextInput from '@/components/ui/appTextInput/AppTextInput';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import { useStyles } from '@/theme/useStyles';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useAuthStore } from '@/store/useAuthStore';
import { toast, useAlertStore } from '@/components/ui/alert/useAlertStore';
import { GlobalLoading } from '@/store/useLoadingStore';
import { normalizeApiError } from '@/api/apiClient';
import NavigationService from '@/navigation/NavigationService';
import analytics from '@/utils/analytics';
import { authApi } from '../api/authApi';
import {
  authenticateBiometric,
  type BiometricCredentials,
  getBiometricCapability,
  getSavedBiometricCredentials,
  isBiometricEnabled,
  saveBiometricCredentials,
} from '../utils/biometricAuth';
import { createLoginStyles } from './LoginScreen.styles';

const DEV_STAFF_ACCOUNTS = [
  { label: 'Chủ (admin)', username: 'admin' },
  { label: 'Quản lý', username: 'manager_hoa' },
  { label: 'Bếp', username: 'chef_hung' },
  { label: 'Thu ngân', username: 'cashier_lan' },
] as const;

const LoginScreen: React.FC = () => {
  const { t } = useTranslation();
  const styles = useStyles(createLoginStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];

  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const user = useAuthStore(state => state.user);
  const setSession = useAuthStore(state => state.setSession);
  const clearSession = useAuthStore(state => state.clearSession);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [usernameError, setUsernameError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [biometricTypeLabel, setBiometricTypeLabel] = useState<string>('Face ID');
  const [savedCredentials, setSavedCredentials] = useState<BiometricCredentials | null>(null);

  useEffect(() => {
    let active = true;
    getBiometricCapability().then(capability => {
      if (!active) return;
      const label = capability.type === 'face' ? 'Face ID' : t('settings.bio_fingerprint');
      const nextSaved =
        capability.hasHardware && capability.enrolled && isBiometricEnabled()
          ? getSavedBiometricCredentials()
          : null;

      setBiometricTypeLabel(prev => (prev === label ? prev : label));
      setSavedCredentials(prev => {
        if (prev === nextSaved) return prev;
        if (
          prev &&
          nextSaved &&
          prev.username === nextSaved.username &&
          prev.password === nextSaved.password
        ) {
          return prev;
        }
        return nextSaved;
      });
    });
    return () => {
      active = false;
    };
  }, [isAuthenticated, t]);

  const validate = useCallback((): boolean => {
    let ok = true;
    if (!username.trim()) {
      setUsernameError(t('auth.username_required'));
      ok = false;
    } else {
      setUsernameError(undefined);
    }

    if (password.trim().length < 6) {
      setPasswordError(t('auth.password_min'));
      ok = false;
    } else {
      setPasswordError(undefined);
    }
    return ok;
  }, [password, t, username]);

  const performLogin = useCallback(
    async (loginUsername: string, loginPassword: string, skipBiometricPrompt = false) => {
      GlobalLoading.show(t('auth.logging_in'));
      try {
        const trimmedUsername = loginUsername.trim();
        const response = await authApi.login({
          username: trimmedUsername,
          password: loginPassword,
        });
        setSession({
          accessToken: response.accessToken,
          user: {
            id: response.username,
            userId: response.userId,
            username: response.username,
            fullName: response.fullName,
            phone: response.phone,
            staffCode: response.staffCode,
            role: response.role,
          },
        });
        analytics.trackEvent('auth_login_success', { role: response.role });
        toast.success(t('auth.login_success'));
        GlobalLoading.hide();

        if (!skipBiometricPrompt) {
          const capability = await getBiometricCapability();
          if (capability.hasHardware && capability.enrolled) {
            const label = capability.type === 'face' ? 'Face ID' : t('settings.bio_fingerprint');
            const existing = getSavedBiometricCredentials();
            const needsPrompt =
              !isBiometricEnabled() ||
              existing?.username !== trimmedUsername ||
              existing?.password !== loginPassword;

            if (needsPrompt) {
              useAlertStore.getState().showAlert({
                title: t('auth.biometric_prompt_title', { type: label }),
                content: t('auth.biometric_prompt_desc', {
                  type: label,
                  username: trimmedUsername,
                }),
                buttons: [
                  {
                    text: t('auth.biometric_later'),
                    style: 'cancel',
                    onPress: () => NavigationService.replace('HomeScreen'),
                  },
                  {
                    text: t('auth.biometric_enable_now'),
                    onPress: async () => {
                      const ok = await authenticateBiometric(
                        t('auth.biometric_verify_to_save', { type: label }),
                        t('common.cancel'),
                      );
                      if (ok) {
                        saveBiometricCredentials({
                          username: trimmedUsername,
                          password: loginPassword,
                        });
                        toast.success(t('auth.biometric_saved_toast', { type: label }));
                      }
                      NavigationService.replace('HomeScreen');
                    },
                  },
                ],
              });
              return;
            }
          }
        }

        NavigationService.replace('HomeScreen');
      } catch (error) {
        GlobalLoading.hide();
        const apiError = normalizeApiError(error);
        analytics.trackEvent('auth_login_failed', { status: apiError.status });
        toast.error(apiError.message);
      }
    },
    [setSession, t],
  );

  const handleLogin = useCallback(async () => {
    if (!validate()) return;
    await performLogin(username, password, false);
  }, [password, performLogin, username, validate]);

  const handleBiometricLogin = useCallback(async () => {
    if (!savedCredentials) return;
    const verified = await authenticateBiometric(
      t('auth.biometric_login_prompt', { type: biometricTypeLabel }),
      t('common.cancel'),
    );
    if (!verified) {
      toast.warning(t('settings.bio_failed'));
      return;
    }
    await performLogin(savedCredentials.username, savedCredentials.password, true);
  }, [biometricTypeLabel, performLogin, savedCredentials, t]);

  const handleLogout = useCallback(() => {
    clearSession();
    analytics.trackEvent('auth_logout');
    toast.success(t('auth.logout_success'));
  }, [clearSession, t]);

  const handleClearUsername = useCallback(() => {
    setUsername('');
    setUsernameError(undefined);
  }, []);

  const handleQuickFill = useCallback((staffUsername: string) => {
    setUsername(staffUsername);
    setPassword('123456');
    setUsernameError(undefined);
    setPasswordError(undefined);
  }, []);

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader title={t('auth.title')} subtitle={t('auth.subtitle')} />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {isAuthenticated && user ? (
            <View style={styles.card}>
              <AppText variant="h2" style={styles.heading}>
                {t('auth.active_session')}
              </AppText>
              <AppText variant="bodySm" color="secondary" style={styles.description}>
                {t('auth.active_session_desc')}
              </AppText>

              <View style={styles.sessionRow}>
                <AppText variant="bodySm" color="secondary">
                  {t('auth.username_label')}
                </AppText>
                <AppText
                  variant="bodySm"
                  weight="semibold"
                  numberOfLines={1}
                  style={styles.sessionValue}>
                  {user.username}
                </AppText>
              </View>

              <View style={styles.sessionRow}>
                <AppText variant="bodySm" color="secondary">
                  {t('auth.fullname_label')}
                </AppText>
                <AppText
                  variant="bodySm"
                  weight="semibold"
                  numberOfLines={1}
                  style={styles.sessionValue}>
                  {user.fullName}
                </AppText>
              </View>

              <View style={styles.sessionRow}>
                <AppText variant="bodySm" color="secondary">
                  {t('auth.role_label')}
                </AppText>
                <AppText
                  variant="bodySm"
                  weight="semibold"
                  numberOfLines={1}
                  style={styles.sessionValue}>
                  {user.role}
                </AppText>
              </View>

              <AppButton
                title={t('auth.profile_and_password')}
                color={theme.info}
                onPress={() => NavigationService.navigate('ProfileScreen')}
                style={styles.secondaryButton}
              />

              <AppButton
                title={t('auth.logout_button')}
                color={theme.error}
                onPress={handleLogout}
                style={styles.secondaryButton}
              />
            </View>
          ) : (
            <View style={styles.card}>
              <AppText variant="h2" style={styles.heading}>
                {t('auth.staff_login_heading')}
              </AppText>
              <AppText variant="bodySm" color="secondary" style={styles.description}>
                {t('auth.staff_login_desc')}
              </AppText>

              <AppTextInput
                label={t('auth.username_label')}
                required
                value={username}
                onChangeText={setUsername}
                onClear={handleClearUsername}
                error={usernameError}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder={t('auth.username_placeholder')}
              />

              <AppTextInput
                label={t('auth.password_label')}
                required
                value={password}
                onChangeText={setPassword}
                error={passwordError}
                secureTextEntry
                placeholder={t('auth.password_placeholder')}
              />

              <AppButton
                title={t('auth.login_button')}
                onPress={handleLogin}
                style={styles.primaryButton}
              />

              {savedCredentials ? (
                <AppButton
                  title={t('auth.biometric_login_button', {
                    type: biometricTypeLabel,
                    username: savedCredentials.username,
                  })}
                  color={theme.success}
                  onPress={handleBiometricLogin}
                  style={styles.secondaryButton}
                />
              ) : null}

              <AppButton
                title={t('auth.register_cta')}
                color={theme.info}
                onPress={() => NavigationService.navigate('RegisterScreen')}
                style={styles.secondaryButton}
              />
            </View>
          )}

          {__DEV__ ? (
            <View style={styles.quickFillSection}>
              <AppText variant="caption" color="accent" weight="bold">
                {t('auth.dev_quick_fill')}
              </AppText>
              <View style={styles.quickFillRow}>
                {DEV_STAFF_ACCOUNTS.map(account => (
                  <AppTag
                    key={account.username}
                    label={account.label}
                    variant="soft"
                    tone="primary"
                    selected={username === account.username}
                    onPress={() => handleQuickFill(account.username)}
                  />
                ))}
              </View>
            </View>
          ) : null}
        </ScrollView>
      </View>
    </AppScreen>
  );
};

export default React.memo(LoginScreen);
