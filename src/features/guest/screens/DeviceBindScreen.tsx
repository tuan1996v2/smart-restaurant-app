import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import type { StaticScreenProps } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppTextInput from '@/components/ui/appTextInput/AppTextInput';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import { toast } from '@/components/ui/alert/useAlertStore';
import { GlobalLoading } from '@/store/useLoadingStore';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useResponsive } from '@/theme/Responsive';
import { useStyles } from '@/theme/useStyles';
import { normalizeApiError } from '@/api/apiClient';
import { getOrCreateDeviceIdentity } from '@/utils/deviceIdentity';
import NavigationService from '@/navigation/NavigationService';
import { useAuthStore } from '@/store/useAuthStore';
import { guestApi } from '../api/guestApi';
import { useGuestOrderStore } from '../store/useGuestOrderStore';
import { createDeviceBindStyles } from './DeviceBindScreen.styles';

type Props = {
  route?: StaticScreenProps<{ tableCode?: string } | undefined>['route'];
};

const DeviceBindScreen: React.FC<Props> = ({ route }) => {
  const { t } = useTranslation();
  const styles = useStyles(createDeviceBindStyles);
  const { isTabletLandscape } = useResponsive();
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];

  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const userStaffCode = useAuthStore(state => state.user?.staffCode);
  const boundTable = useGuestOrderStore(state => state.boundTable);
  const applyDeviceBinding = useGuestOrderStore(state => state.applyDeviceBinding);

  const identity = useMemo(() => getOrCreateDeviceIdentity(), []);

  const [tableCode, setTableCode] = useState(route?.params?.tableCode ?? boundTable?.code ?? '');
  const [staffCode, setStaffCode] = useState(userStaffCode ?? '');
  const [conflictMessage, setConflictMessage] = useState<string | null>(null);
  const [forceMode, setForceMode] = useState(false);

  useEffect(() => {
    if (userStaffCode && !forceMode) {
      setStaffCode(prev => (prev ? prev : userStaffCode));
    }
  }, [forceMode, userStaffCode]);

  const handleBind = useCallback(
    async (isForceOverride = forceMode) => {
      const cleanTableCode = tableCode.trim().toUpperCase();
      const cleanStaffCode = staffCode.trim();

      if (!cleanTableCode) {
        toast.warning(t('device_bind.table_code_required'));
        return;
      }
      if (!/^\d{6}$/.test(cleanStaffCode)) {
        toast.warning(t('device_bind.staff_code_invalid'));
        return;
      }

      GlobalLoading.show(t('device_bind.binding'));
      try {
        const binding = await guestApi.bindDevice({
          tableCode: cleanTableCode,
          staffCode: cleanStaffCode,
          deviceId: identity.deviceId,
          deviceName: identity.deviceName,
          force: isForceOverride,
        });
        applyDeviceBinding(binding);
        setConflictMessage(null);
        setForceMode(false);
        toast.success(
          t('device_bind.bind_success', {
            code: binding.tableCode,
            name: binding.tableName,
          }),
        );
        NavigationService.reset('HomeScreen');
      } catch (error) {
        const apiError = normalizeApiError(error);
        if (apiError.status === 409) {
          setConflictMessage(apiError.message);
        } else {
          toast.error(apiError.message);
        }
      } finally {
        GlobalLoading.hide();
      }
    },
    [
      applyDeviceBinding,
      forceMode,
      identity.deviceId,
      identity.deviceName,
      staffCode,
      t,
      tableCode,
    ],
  );

  const handleEnableForceTakeover = useCallback(() => {
    setForceMode(true);
    setStaffCode('');
  }, []);

  const formCardNode = (
    <View style={[styles.card, isTabletLandscape && styles.landscapeFormCard]}>
      <AppText variant="h3">{t('device_bind.form_heading')}</AppText>
      <AppText variant="bodySm" color="secondary">
        {t('device_bind.form_desc')}
      </AppText>

      {userStaffCode && !forceMode ? (
        <View style={styles.myStaffCodeBox}>
          <View style={styles.myStaffCodeInfo}>
            <AppText variant="caption" color="secondary">
              {t('device_bind.logged_staff_code_title')}
            </AppText>
            <AppText variant="h2" color="primary">
              {userStaffCode}
            </AppText>
          </View>
          <AppTag
            label={t('device_bind.use_my_code_cta')}
            tone="primary"
            variant="solid"
            size="md"
            onPress={() => setStaffCode(userStaffCode)}
          />
        </View>
      ) : null}

      {forceMode ? (
        <View style={styles.forceModeBanner}>
          <AppText variant="bodySm" weight="bold" color="error">
            {t('device_bind.force_mode_title')}
          </AppText>
          <AppText variant="caption" color="secondary">
            {t('device_bind.force_mode_desc')}
          </AppText>
        </View>
      ) : null}

      <AppTextInput
        label={t('device_bind.table_code_label')}
        required
        value={tableCode}
        onChangeText={val => {
          setTableCode(val);
          setConflictMessage(null);
          setForceMode(false);
        }}
        placeholder="101, 201, S01, V01..."
        autoCapitalize="characters"
        containerStyle={styles.inputCompact}
      />

      <AppTextInput
        label={
          forceMode ? t('device_bind.manager_staff_code_label') : t('device_bind.staff_code_label')
        }
        required
        value={staffCode}
        onChangeText={setStaffCode}
        keyboardType="number-pad"
        maxLength={6}
        placeholder="123456"
        containerStyle={styles.inputCompact}
      />

      {conflictMessage ? (
        <View style={styles.conflictBanner}>
          <AppText variant="bodySm" weight="semibold" color="warning">
            {conflictMessage}
          </AppText>
          {!forceMode ? (
            <AppButton
              title={t('device_bind.force_takeover_cta')}
              size="sm"
              color={theme.warning}
              onPress={handleEnableForceTakeover}
            />
          ) : null}
        </View>
      ) : null}

      <View style={styles.dualRow}>
        <AppButton
          title={forceMode ? t('device_bind.confirm_force_cta') : t('device_bind.submit_cta')}
          size="lg"
          color={forceMode ? theme.error : theme.primary}
          onPress={() => handleBind(forceMode)}
          style={styles.flexBtn}
        />
        {forceMode ? (
          <AppButton
            title={t('common.cancel')}
            size="lg"
            color={theme.info}
            onPress={() => setForceMode(false)}
          />
        ) : null}
      </View>
    </View>
  );

  const helperColumnNode = (
    <View style={styles.helperColumn}>
      <View style={styles.forgotCodeCard}>
        <AppText variant="h3">{t('device_bind.forgot_code_title')}</AppText>
        <AppText variant="bodySm" color="secondary">
          {t('device_bind.forgot_code_step1')}
        </AppText>
        <AppText variant="bodySm" color="secondary">
          {t('device_bind.forgot_code_step2')}
        </AppText>
        {!isAuthenticated ? (
          <AppButton
            title={t('device_bind.login_to_fill_cta')}
            size="md"
            color={theme.info}
            onPress={() => NavigationService.navigate('LoginScreen')}
          />
        ) : null}
      </View>

      <View style={styles.deviceMetaBox}>
        <AppText variant="label" color="secondary">
          {t('device_bind.device_identity_label')}
        </AppText>
        <AppText variant="bodySm" weight="semibold">
          {identity.deviceName}
        </AppText>
        <AppText variant="caption" color="secondary">
          ID: {identity.deviceId}
        </AppText>
      </View>
    </View>
  );

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader title={t('device_bind.title')} subtitle={t('device_bind.subtitle')} />

        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            isTabletLandscape && styles.scrollContentLandscape,
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {isTabletLandscape ? (
            <View style={styles.landscapeShell}>
              {formCardNode}
              {helperColumnNode}
            </View>
          ) : (
            <>
              {formCardNode}
              {helperColumnNode}
            </>
          )}
        </ScrollView>
      </View>
    </AppScreen>
  );
};

export default memo(DeviceBindScreen);
