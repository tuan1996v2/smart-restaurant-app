import React, { memo, useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import * as ExpoClipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppTextInput from '@/components/ui/appTextInput/AppTextInput';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import AppAvatar from '@/components/ui/appAvatar/AppAvatar';
import { toast } from '@/components/ui/alert/useAlertStore';
import { GlobalLoading } from '@/store/useLoadingStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useResponsive } from '@/theme/Responsive';
import { useStyles } from '@/theme/useStyles';
import { normalizeApiError } from '@/api/apiClient';
import NavigationService from '@/navigation/NavigationService';
import { authApi } from '../api/authApi';
import { createProfileStyles } from './ProfileScreen.styles';

const GLASS_LIGHT = ['rgba(255, 255, 255, 0.96)', 'rgba(241, 245, 249, 0.90)'] as const;
const GLASS_DARK = ['rgba(15, 23, 42, 0.94)', 'rgba(30, 41, 59, 0.88)'] as const;
const HERO_LIGHT = [
  'rgba(224, 231, 255, 0.92)',
  'rgba(219, 234, 254, 0.78)',
  'rgba(248, 250, 252, 0.96)',
] as const;
const HERO_DARK = [
  'rgba(99, 102, 241, 0.24)',
  'rgba(59, 130, 246, 0.16)',
  'rgba(15, 23, 42, 0.86)',
] as const;
const GRAD_START = { x: 0, y: 0 } as const;
const GRAD_END = { x: 1, y: 1 } as const;

const ProfileScreen: React.FC = () => {
  const { t } = useTranslation();
  const styles = useStyles(createProfileStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const { isTabletLandscape } = useResponsive();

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

  const glassColors = mode === 'dark' ? GLASS_DARK : GLASS_LIGHT;
  const heroColors = mode === 'dark' ? HERO_DARK : HERO_LIGHT;

  const identityHeroNode = (
    <LinearGradient
      colors={heroColors}
      start={GRAD_START}
      end={GRAD_END}
      style={[styles.glassCard, isTabletLandscape && styles.glassCardFull]}>
      <View style={styles.formBlock}>
        <View style={styles.heroIdentityRow}>
          <AppAvatar name={fullName || user?.username || 'Staff'} size="xl" status="online" />
          <View style={styles.heroIdentityInfo}>
            <AppText variant={isTabletLandscape ? 'h2' : 'h3'} numberOfLines={1}>
              {fullName || user?.fullName}
            </AppText>
            <AppText variant="bodySm" color="secondary" numberOfLines={1}>
              @{user?.username}
            </AppText>
          </View>
          <AppTag label={roleLabel || user?.role || '-'} tone="primary" variant="soft" size="lg" />
        </View>

        {staffCode ? (
          <View style={styles.staffCodeCard}>
            <AppText variant="label" color="secondary">
              {t('auth.staff_code_title')}
            </AppText>
            <View style={styles.staffCodeRow}>
              <AppText style={styles.staffCodeDigits} numberOfLines={1} adjustsFontSizeToFit>
                {staffCode}
              </AppText>
              <AppTag
                label={t('auth.copy_staff_code')}
                tone="primary"
                variant="solid"
                size="lg"
                onPress={handleCopyStaffCode}
              />
            </View>
            <AppText variant="bodySm" color="secondary">
              {t('auth.staff_code_hint')}
            </AppText>
          </View>
        ) : null}
      </View>

      <View style={styles.securityActionsBlock}>
        <AppText variant="bodySm" color="secondary">
          {t('auth.change_password_hint')}
        </AppText>
        <View style={styles.dualActionRow}>
          <AppButton
            title={t('auth.change_password_title')}
            size="lg"
            color={theme.info}
            onPress={() => NavigationService.navigate('ChangePasswordScreen')}
            style={[styles.flexBtn, styles.bigActionBtn]}
          />
          <AppButton
            title={t('auth.logout_button')}
            size="lg"
            color={theme.error}
            onPress={handleLogout}
            style={[styles.flexBtn, styles.bigActionBtn]}
          />
        </View>
      </View>
    </LinearGradient>
  );

  const editFormNode = (
    <LinearGradient
      colors={glassColors}
      start={GRAD_START}
      end={GRAD_END}
      style={[styles.glassCard, isTabletLandscape && styles.glassCardFull]}>
      <View style={styles.formBlock}>
        <AppText variant={isTabletLandscape ? 'h2' : 'h3'}>{t('auth.profile_title')}</AppText>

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
      </View>

      <AppButton
        title={t('auth.save_profile')}
        size="lg"
        onPress={handleSaveProfile}
        style={styles.bigActionBtn}
      />
    </LinearGradient>
  );

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader
          title={t('auth.profile_title')}
          subtitle={user ? `@${user.username}` : undefined}
        />

        {isTabletLandscape ? (
          <View style={styles.landscapeRoot}>
            <View style={styles.landscapeLeftCol}>{identityHeroNode}</View>
            <View style={styles.landscapeRightCol}>{editFormNode}</View>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {identityHeroNode}
            {editFormNode}
          </ScrollView>
        )}
      </View>
    </AppScreen>
  );
};

export default memo(ProfileScreen);
