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
import { syncBiometricPasswordIfSaved } from '../utils/biometricAuth';
import { createChangePasswordStyles } from './ChangePasswordScreen.styles';

const ChangePasswordScreen: React.FC = () => {
  const { t } = useTranslation();
  const styles = useStyles(createChangePasswordStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const user = useAuthStore(state => state.user);

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [countdownKey, setCountdownKey] = useState(1);
  const [canResend, setCanResend] = useState(false);

  const handleResendOtp = useCallback(() => {
    setOtp('');
    setCanResend(false);
    setCountdownKey(prev => prev + 1);
    toast.success(t('auth.otp_sent_toast'));
  }, [t]);

  const handleSubmit = useCallback(async () => {
    if (!oldPassword.trim()) {
      toast.warning(t('auth.old_password_required'));
      return;
    }
    if (newPassword.trim().length < 6) {
      toast.warning(t('auth.new_password_min'));
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast.warning(t('auth.password_mismatch'));
      return;
    }
    if (otp.trim().length !== 6) {
      toast.warning(t('auth.otp_invalid'));
      return;
    }

    GlobalLoading.show(t('auth.changing_password'));
    try {
      await authApi.changeMyPassword({
        oldPassword,
        newPassword,
        otp: otp.trim(),
      });
      if (user?.username) {
        syncBiometricPasswordIfSaved(user.username, newPassword);
      }
      toast.success(t('auth.change_password_success'));
      NavigationService.back();
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      GlobalLoading.hide();
    }
  }, [confirmNewPassword, newPassword, oldPassword, otp, t, user?.username]);

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader
          title={t('auth.change_password_title')}
          subtitle={user ? `@${user.username}` : undefined}
        />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <AppText variant="bodySm" color="secondary">
              {t('auth.change_password_desc')}
            </AppText>

            <AppTextInput
              label={t('auth.old_password_label')}
              required
              value={oldPassword}
              onChangeText={setOldPassword}
              secureTextEntry
              placeholder={t('auth.old_password_placeholder')}
              containerStyle={styles.inputCompact}
            />

            <AppTextInput
              label={t('auth.new_password_label')}
              required
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              placeholder={t('auth.new_password_placeholder')}
              containerStyle={styles.inputCompact}
            />

            <AppTextInput
              label={t('auth.confirm_new_password_label')}
              required
              value={confirmNewPassword}
              onChangeText={setConfirmNewPassword}
              secureTextEntry
              placeholder={t('auth.confirm_password_placeholder')}
              containerStyle={styles.inputCompact}
            />

            <OtpCodeField
              value={otp}
              onChange={setOtp}
              countdownKey={countdownKey}
              canResend={canResend}
              onCountdownFinish={() => setCanResend(true)}
              onResendOtp={handleResendOtp}
              helperText={t('auth.otp_6_digits_hint')}
            />

            <AppButton title={t('auth.change_password_button')} onPress={handleSubmit} />
          </View>
        </ScrollView>
      </View>
    </AppScreen>
  );
};

export default memo(ChangePasswordScreen);
