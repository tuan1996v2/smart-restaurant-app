import React, { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppTextInput from '@/components/ui/appTextInput/AppTextInput';
import AppButton from '@/components/ui/appButton/AppButton';
import { useStyles } from '@/theme/useStyles';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useAuthStore } from '@/store/useAuthStore';
import { useAlertStore } from '@/components/ui/alert/useAlertStore';
import { GlobalLoading } from '@/store/useLoadingStore';
import { isValidEmail } from '@/utils/validators';
import { normalizeApiError } from '@/api/apiClient';
import analytics from '@/utils/analytics';
import { authApi } from '../api/authApi';
import { createLoginStyles } from './LoginScreen.styles';

const LoginScreen: React.FC = () => {
  const styles = useStyles(createLoginStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];

  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const user = useAuthStore(state => state.user);
  const setSession = useAuthStore(state => state.setSession);
  const clearSession = useAuthStore(state => state.clearSession);
  const showToast = useAlertStore(state => state.showToast);

  const [email, setEmail] = useState('dev@superapp.vn');
  const [password, setPassword] = useState('SuperApp123');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();

  const validate = useCallback((): boolean => {
    let ok = true;
    if (!isValidEmail(email)) {
      setEmailError('Email không đúng định dạng.');
      ok = false;
    } else {
      setEmailError(undefined);
    }

    if (password.trim().length < 6) {
      setPasswordError('Mật khẩu cần tối thiểu 6 ký tự.');
      ok = false;
    } else {
      setPasswordError(undefined);
    }
    return ok;
  }, [email, password]);

  const handleLoginApi = useCallback(async () => {
    if (!validate()) return;
    GlobalLoading.show('Đang đăng nhập...');
    try {
      const response = await authApi.login({ email: email.trim(), password });
      setSession({
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
        user: response.user,
      });
      analytics.setUserId(response.user.id);
      analytics.trackEvent('auth_login_success', { method: 'api' });
      showToast('Đăng nhập thành công (đã mã hóa token vào Secure MMKV).', 'success');
    } catch (error) {
      const apiError = normalizeApiError(error);
      analytics.trackEvent('auth_login_failed', { status: apiError.status });
      showToast(apiError.message, 'error');
    } finally {
      GlobalLoading.hide();
    }
  }, [email, password, setSession, showToast, validate]);

  const handleDemoSession = useCallback(() => {
    if (!validate()) return;
    const demoUser = {
      id: 'usr_demo_001',
      name: 'Super App Engineer',
      email: email.trim(),
    };
    setSession({
      accessToken: 'demo_encrypted_access_token_v1',
      refreshToken: 'demo_encrypted_refresh_token_v1',
      user: demoUser,
    });
    analytics.setUserId(demoUser.id);
    analytics.trackEvent('auth_login_success', { method: 'demo' });
    showToast('Đã lưu phiên Demo vào Encrypted MMKV (giữ nguyên sau khi restart app).', 'success');
  }, [email, setSession, showToast, validate]);

  const handleLogout = useCallback(() => {
    clearSession();
    analytics.reset();
    analytics.trackEvent('auth_logout');
    showToast('Đã xóa phiên khỏi Secure MMKV.', 'success');
  }, [clearSession, showToast]);

  const handleClearEmail = useCallback(() => {
    setEmail('');
    setEmailError(undefined);
  }, []);

  return (
    <AppScreen edges={[]} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader title="Auth Feature" subtitle="Feature-Sliced + Encrypted MMKV" />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {isAuthenticated && user ? (
            <View style={styles.card}>
              <AppText variant="h2" style={styles.heading}>
                Phiên đang hoạt động
              </AppText>
              <AppText variant="bodySm" color="secondary" style={styles.description}>
                Token đã được lưu tự động trong kho mã hóa AES riêng biệt (app-secure-storage).
              </AppText>

              <View style={styles.sessionRow}>
                <AppText variant="bodySm" color="secondary">
                  User ID
                </AppText>
                <AppText
                  variant="bodySm"
                  weight="semibold"
                  numberOfLines={1}
                  style={styles.sessionValue}>
                  {user.id}
                </AppText>
              </View>

              <View style={styles.sessionRow}>
                <AppText variant="bodySm" color="secondary">
                  Họ tên
                </AppText>
                <AppText
                  variant="bodySm"
                  weight="semibold"
                  numberOfLines={1}
                  style={styles.sessionValue}>
                  {user.name}
                </AppText>
              </View>

              <View style={styles.sessionRow}>
                <AppText variant="bodySm" color="secondary">
                  Email
                </AppText>
                <AppText
                  variant="bodySm"
                  weight="semibold"
                  numberOfLines={1}
                  style={styles.sessionValue}>
                  {user.email ?? '-'}
                </AppText>
              </View>

              <AppButton
                title="Đăng xuất"
                color={theme.error}
                onPress={handleLogout}
                style={styles.secondaryButton}
              />
            </View>
          ) : (
            <View style={styles.card}>
              <AppText variant="h2" style={styles.heading}>
                Đăng nhập tài khoản
              </AppText>
              <AppText variant="bodySm" color="secondary" style={styles.description}>
                Module mẫu chuẩn Feature-Sliced (src/features/auth) tích hợp Design System,
                apiClient 401 Queue, Analytics và Encrypted MMKV.
              </AppText>

              <AppTextInput
                label="Email"
                required
                value={email}
                onChangeText={setEmail}
                onClear={handleClearEmail}
                error={emailError}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholder="name@company.com"
              />

              <AppTextInput
                label="Mật khẩu"
                required
                value={password}
                onChangeText={setPassword}
                error={passwordError}
                secureTextEntry
                placeholder="Nhập mật khẩu"
              />

              <AppButton
                title="Đăng nhập (API thật)"
                onPress={handleLoginApi}
                style={styles.primaryButton}
              />

              <AppButton
                title="Tạo phiên Demo (Local)"
                color={theme.info}
                onPress={handleDemoSession}
                style={styles.secondaryButton}
              />
            </View>
          )}

          <View style={styles.hintBox}>
            <AppText variant="caption" color="accent" weight="bold">
              KIẾN TRÚC FEATURE-SLICED
            </AppText>
            <AppText variant="bodySm" color="secondary">
              Mỗi đội nghiệp vụ trong Super App (auth, payments, booking, wallet...) chỉ cần nhân
              bản thư mục src/features/&lt;domain&gt; với api/, screens/, components/ và export duy
              nhất qua index.ts.
            </AppText>
          </View>
        </ScrollView>
      </View>
    </AppScreen>
  );
};

export default React.memo(LoginScreen);
