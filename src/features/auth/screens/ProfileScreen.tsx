import React, { memo, useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import * as ExpoClipboard from 'expo-clipboard';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppTextInput from '@/components/ui/appTextInput/AppTextInput';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import { toast } from '@/components/ui/alert/useAlertStore';
import { GlobalLoading } from '@/store/useLoadingStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useStyles } from '@/theme/useStyles';
import { normalizeApiError } from '@/api/apiClient';
import NavigationService from '@/navigation/NavigationService';
import { authApi } from '../api/authApi';
import { createProfileStyles } from './ProfileScreen.styles';

const ProfileScreen: React.FC = () => {
  const { t } = useTranslation();
  const styles = useStyles(createProfileStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];

  const user = useAuthStore(state => state.user);
  const updateUser = useAuthStore(state => state.updateUser);
  const clearSession = useAuthStore(state => state.clearSession);

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [staffCode, setStaffCode] = useState<string>(user?.staffCode ?? '');
  const [roleLabel, setRoleLabel] = useState<string>(user?.role ?? '');

  useEffect(() => {
    authApi
      .getMyProfile()
      .then(profile => {
        const nextFullName = profile.fullName;
        const nextPhone = profile.phone ?? '';
        const nextStaffCode = profile.staffCode ?? '';
        const nextRoleLabel = profile.roleLabel || profile.role;
        const currentUser = useAuthStore.getState().user;

        setFullName(prev => (prev === nextFullName ? prev : nextFullName));
        setPhone(prev => (prev === nextPhone ? prev : nextPhone));
        setStaffCode(prev => (prev === nextStaffCode ? prev : nextStaffCode));
        setRoleLabel(prev => (prev === nextRoleLabel ? prev : nextRoleLabel));

        if (
          !currentUser ||
          currentUser.userId !== profile.id ||
          currentUser.fullName !== profile.fullName ||
          currentUser.phone !== profile.phone ||
          currentUser.staffCode !== profile.staffCode ||
          currentUser.role !== profile.role
        ) {
          updateUser({
            userId: profile.id,
            fullName: profile.fullName,
            phone: profile.phone,
            staffCode: profile.staffCode,
            role: profile.role,
          });
        }
      })
      .catch(() => {});
  }, [updateUser]);

  const handleCopyStaffCode = useCallback(async () => {
    if (!staffCode) return;
    await ExpoClipboard.setStringAsync(staffCode);
    toast.success(t('auth.staff_code_copied', { code: staffCode }));
  }, [staffCode, t]);

  const handleSaveProfile = useCallback(async () => {
    if (!fullName.trim()) {
      toast.warning(t('auth.fullname_required'));
      return;
    }

    GlobalLoading.show(t('auth.updating_profile'));
    try {
      const updated = await authApi.updateMyProfile({
        fullName: fullName.trim(),
        phone: phone.trim() || undefined,
      });
      updateUser({
        userId: updated.id,
        fullName: updated.fullName,
        phone: updated.phone,
        role: updated.role,
      });
      toast.success(t('auth.profile_updated'));
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      GlobalLoading.hide();
    }
  }, [fullName, phone, t, updateUser]);

  const handleLogout = useCallback(() => {
    clearSession();
    toast.success(t('auth.logout_success'));
    NavigationService.replace('HomeScreen');
  }, [clearSession, t]);

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader
          title={t('auth.profile_title')}
          subtitle={user ? `@${user.username}` : undefined}
        />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {staffCode ? (
            <View style={styles.staffCodeCard}>
              <AppText variant="label" color="secondary">
                {t('auth.staff_code_title')}
              </AppText>
              <View style={styles.staffCodeRow}>
                <AppText variant="display" color="primary" style={styles.staffCodeDigits}>
                  {staffCode}
                </AppText>
                <AppTag
                  label={t('auth.copy_staff_code')}
                  tone="primary"
                  variant="solid"
                  size="md"
                  onPress={handleCopyStaffCode}
                />
              </View>
              <AppText variant="caption" color="secondary">
                {t('auth.staff_code_hint')}
              </AppText>
            </View>
          ) : null}

          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <AppText variant="bodySm" color="secondary">
                {t('auth.role_label')}
              </AppText>
              <AppTag
                label={roleLabel || user?.role || '-'}
                tone="primary"
                variant="soft"
                size="sm"
              />
            </View>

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

            <AppButton
              title={t('auth.save_profile')}
              onPress={handleSaveProfile}
              style={styles.actionBtn}
            />
          </View>

          <View style={styles.card}>
            <AppText variant="h3">{t('auth.security_section')}</AppText>
            <AppText variant="bodySm" color="secondary">
              {t('auth.change_password_hint')}
            </AppText>
            <AppButton
              title={t('auth.change_password_title')}
              color={theme.info}
              onPress={() => NavigationService.navigate('ChangePasswordScreen')}
            />
            <AppButton
              title={t('auth.logout_button')}
              color={theme.error}
              onPress={handleLogout}
              style={styles.actionBtn}
            />
          </View>
        </ScrollView>
      </View>
    </AppScreen>
  );
};

export default memo(ProfileScreen);
