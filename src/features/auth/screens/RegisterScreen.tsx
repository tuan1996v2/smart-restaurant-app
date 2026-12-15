import React, { memo, useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppTextInput from '@/components/ui/appTextInput/AppTextInput';
import AppButton from '@/components/ui/appButton/AppButton';
import { toast } from '@/components/ui/alert/useAlertStore';
import { GlobalLoading } from '@/store/useLoadingStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useStyles } from '@/theme/useStyles';
import { normalizeApiError } from '@/api/apiClient';
import NavigationService from '@/navigation/NavigationService';
import { authApi } from '../api/authApi';
import OtpCodeField from '../components/OtpCodeField';
import { createRegisterStyles } from './RegisterScreen.styles';

type RegisterStep = 'form' | 'otp';

const RegisterScreen: React.FC = () => {
  const { t } = useTranslation();
  const styles = useStyles(createRegisterStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const setSession = useAuthStore(state => state.setSession);

  const [step, setStep] = useState<RegisterStep>('form');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [countdownKey, setCountdownKey] = useState(1);
  const [canResend, setCanResend] = useState(false);

  const validateForm = useCallback((): boolean => {
    if (!username.trim()) {
      toast.warning(t('auth.username_required'));
      return false;
    }
    if (!fullName.trim()) {
      toast.warning(t('auth.fullname_required'));
      return false;
    }
    if (password.trim().length < 6) {
      toast.warning(t('auth.password_min'));
      return false;
    }
    if (password !== confirmPassword) {
      toast.warning(t('auth.password_mismatch'));
      return false;
    }
    return true;
  }, [confirmPassword, fullName, password, t, username]);

  const handleRequestOtp = useCallback(() => {
    if (!validateForm()) return;
    setOtp('');
    setCanResend(false);
    setCountdownKey(prev => prev + 1);
    setStep('otp');
    toast.success(t('auth.otp_sent_toast'));
  }, [t, validateForm]);

  const handleResendOtp = useCallback(() => {
    setOtp('');
    setCanResend(false);
    setCountdownKey(prev => prev + 1);
    toast.success(t('auth.otp_sent_toast'));
  }, [t]);

  const handleSubmitRegister = useCallback(async () => {
    if (otp.trim().length !== 6) {
      toast.warning(t('auth.otp_invalid'));
      return;
    }

    GlobalLoading.show(t('auth.registering'));
    try {
      const response = await authApi.register({
        username: username.trim(),
        password,
        fullName: fullName.trim(),
        phone: phone.trim() || undefined,
        otp: otp.trim(),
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
      toast.success(t('auth.register_success'));
      NavigationService.replace('HomeScreen');
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      GlobalLoading.hide();
    }
  }, [fullName, otp, password, phone, setSession, t, username]);

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader
          title={t('auth.register_title')}
          subtitle={step === 'form' ? t('auth.register_subtitle') : t('auth.otp_step_subtitle')}
        />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {step === 'form' ? (
            <View style={styles.card}>
              <AppText variant="h2">{t('auth.register_heading')}</AppText>
              <AppText variant="bodySm" color="secondary">
                {t('auth.register_desc')}
              </AppText>

              <AppTextInput
                label={t('auth.username_label')}
                required
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder={t('auth.username_placeholder')}
                containerStyle={styles.inputCompact}
              />

              <AppTextInput
                label={t('auth.fullname_label')}
                required
                value={fullName}
                onChangeText={setFullName}
                placeholder={t('auth.fullname_placeholder')}
                containerStyle={styles.inputCompact}
              />

              <AppTextInput
                label={t('admin.phone_label')}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="0901234567"
                containerStyle={styles.inputCompact}
              />

              <AppTextInput
                label={t('auth.password_label')}
                required
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                placeholder={t('auth.password_placeholder')}
                containerStyle={styles.inputCompact}
              />

              <AppTextInput
                label={t('auth.confirm_password_label')}
                required
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
                placeholder={t('auth.confirm_password_placeholder')}
                containerStyle={styles.inputCompact}
              />

              <AppButton title={t('auth.continue_to_otp')} onPress={handleRequestOtp} />
            </View>
          ) : (
            <View style={styles.card}>
              <View style={styles.otpBanner}>
                <AppText variant="caption" color="accent" weight="bold">
                  {t('auth.otp_verify_title')}
                </AppText>
                <AppText variant="bodySm" color="secondary">
                  {t('auth.otp_verify_desc', {
                    target: phone.trim() || username.trim(),
                  })}
                </AppText>
              </View>

              <OtpCodeField
                value={otp}
                onChange={setOtp}
                countdownKey={countdownKey}
                canResend={canResend}
                onCountdownFinish={() => setCanResend(true)}
                onResendOtp={handleResendOtp}
                helperText={t('auth.otp_6_digits_hint')}
              />

              <AppButton title={t('auth.confirm_register')} onPress={handleSubmitRegister} />
              <AppButton
                title={t('common.back')}
                color={theme.textSecondary}
                onPress={() => setStep('form')}
                style={styles.secondaryBtn}
              />
            </View>
          )}
        </ScrollView>
      </View>
    </AppScreen>
  );
};

export default memo(RegisterScreen);
