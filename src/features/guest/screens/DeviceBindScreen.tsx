import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import type { StaticScreenProps } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppPress from '@/components/ui/appPress/AppPress';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import { toast } from '@/components/ui/alert/useAlertStore';
import { GlobalLoading } from '@/store/useLoadingStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useResponsive } from '@/theme/Responsive';
import { useStyles } from '@/theme/useStyles';
import { normalizeApiError } from '@/api/apiClient';
import type { TableResponse } from '@/api/types';
import { getOrCreateDeviceIdentity } from '@/utils/deviceIdentity';
import NavigationService from '@/navigation/NavigationService';
import { guestApi } from '../api/guestApi';
import { useGuestOrderStore } from '../store/useGuestOrderStore';
import { createDeviceBindStyles } from './DeviceBindScreen.styles';

type Props = StaticScreenProps<{ tableCode?: string } | undefined>;

const QUICK_TABLE_CODES = ['101', '102', '103', '201', 'S01', 'V01'] as const;

const GLASS_CARD_LIGHT = ['rgba(255, 255, 255, 0.96)', 'rgba(241, 245, 249, 0.90)'] as const;
const GLASS_CARD_DARK = ['rgba(15, 23, 42, 0.94)', 'rgba(30, 41, 59, 0.88)'] as const;
const POSTER_LIGHT = [
  'rgba(224, 231, 255, 0.92)',
  'rgba(219, 234, 254, 0.78)',
  'rgba(248, 250, 252, 0.96)',
] as const;
const POSTER_DARK = [
  'rgba(99, 102, 241, 0.24)',
  'rgba(59, 130, 246, 0.16)',
  'rgba(15, 23, 42, 0.86)',
] as const;
const GRAD_START = { x: 0, y: 0 } as const;
const GRAD_END = { x: 1, y: 1 } as const;

const DeviceBindScreen: React.FC<Props> = ({ route }) => {
  const { t } = useTranslation();
  const styles = useStyles(createDeviceBindStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const { isTabletLandscape } = useResponsive();

  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const userStaffCode = useAuthStore(state => state.user?.staffCode);
  const boundTable = useGuestOrderStore(state => state.boundTable);
  const applyDeviceBinding = useGuestOrderStore(state => state.applyDeviceBinding);

  const identity = useMemo(() => getOrCreateDeviceIdentity(), []);
  const [tableCode, setTableCode] = useState(
    () => route?.params?.tableCode ?? boundTable?.code ?? '',
  );
  const [staffCode, setStaffCode] = useState(() => userStaffCode ?? '');
  const [conflictMessage, setConflictMessage] = useState<string | null>(null);
  const [forceMode, setForceMode] = useState(false);
  const [unboundTables, setUnboundTables] = useState<TableResponse[]>([]);

  useEffect(() => {
    if (!isAuthenticated) {
      setUnboundTables([]);
      return;
    }
    let active = true;
    guestApi
      .searchTables({ size: 50 })
      .then(page => {
        if (!active) return;
        setUnboundTables(page.content.filter(item => !item.deviceBound));
      })
      .catch(() => {
        // Fallback to quick preset codes silently
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const handleSelectQuickTable = useCallback((code: string) => {
    setTableCode(code);
    setConflictMessage(null);
    setForceMode(false);
  }, []);

  const handleBind = useCallback(
    async (forceTakeover = false) => {
      const normalizedTable = tableCode.trim().toUpperCase();
      const normalizedStaff = staffCode.trim();

      if (!normalizedTable) {
        toast.warning(t('device_bind.table_code_required'));
        return;
      }
      if (!/^\d{6}$/.test(normalizedStaff)) {
        toast.warning(t('device_bind.staff_code_invalid'));
        return;
      }

      setConflictMessage(null);
      GlobalLoading.show(t('device_bind.binding'));
      try {
        const result = await guestApi.bindDevice({
          tableCode: normalizedTable,
          staffCode: normalizedStaff,
          deviceId: identity.deviceId,
          deviceName: identity.deviceName,
          force: forceTakeover,
        });
        applyDeviceBinding(result);
        toast.success(
          t('device_bind.bind_success', {
            code: result.tableCode,
            name: result.tableName,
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
    [identity.deviceId, identity.deviceName, applyDeviceBinding, staffCode, t, tableCode],
  );

  const handleEnableForceTakeover = useCallback(() => {
    setForceMode(true);
    setStaffCode('');
  }, []);

  const glassCardColors = mode === 'dark' ? GLASS_CARD_DARK : GLASS_CARD_LIGHT;
  const posterColors = mode === 'dark' ? POSTER_DARK : POSTER_LIGHT;
  const displayCode = tableCode.trim().toUpperCase() || '--';

  const formCardContent = (
    <>
      <View style={styles.formTopBlock}>
        <View style={styles.titleBlock}>
          <AppText variant={isTabletLandscape ? 'h1' : 'h2'}>
            {t('device_bind.form_heading')}
          </AppText>
          <AppText variant={isTabletLandscape ? 'body' : 'bodySm'} color="secondary">
            {t('device_bind.form_desc')}
          </AppText>
        </View>

        <View style={styles.inputsGridRow}>
          <View style={styles.compactInputBox}>
            <AppText variant="bodySm" weight="bold">
              {t('device_bind.table_code_label')} *
            </AppText>
            <View style={styles.compactInputInner}>
              <TextInput
                value={tableCode}
                onChangeText={val => {
                  setTableCode(val);
                  setConflictMessage(null);
                  setForceMode(false);
                }}
                placeholder="101"
                placeholderTextColor={theme.textMuted}
                autoCapitalize="characters"
                maxLength={8}
                allowFontScaling={false}
                style={styles.bigCodeInputText}
              />
            </View>
          </View>

          <View style={styles.compactInputBox}>
            <AppText variant="bodySm" weight="bold">
              {forceMode
                ? t('device_bind.manager_staff_code_label')
                : t('device_bind.staff_code_label')}{' '}
              *
            </AppText>
            <View style={styles.compactInputInner}>
              <TextInput
                value={staffCode}
                onChangeText={setStaffCode}
                keyboardType="number-pad"
                maxLength={6}
                placeholder="123456"
                placeholderTextColor={theme.textMuted}
                allowFontScaling={false}
                style={styles.bigCodeInputText}
              />
            </View>
          </View>
        </View>

        <View style={styles.unboundSection}>
          <AppText variant="bodySm" weight="bold" color="secondary">
            {unboundTables.length > 0
              ? t('device_bind.unbound_tables_title', { count: unboundTables.length })
              : t('device_bind.quick_tables_title')}
          </AppText>
          <View style={styles.quickTablesWrap}>
            {unboundTables.length > 0
              ? unboundTables.slice(0, 8).map(tbl => {
                  const active = displayCode === tbl.code;
                  return (
                    <AppPress
                      key={tbl.id}
                      disableAnimation
                      onPress={() => handleSelectQuickTable(tbl.code)}
                      style={[styles.quickTableChip, active && styles.quickTableChipActive]}>
                      <AppText
                        variant="h3"
                        weight="bold"
                        color={active ? 'inverted' : undefined}
                        numberOfLines={1}>
                        {tbl.code}
                      </AppText>
                    </AppPress>
                  );
                })
              : QUICK_TABLE_CODES.map(code => {
                  const active = displayCode === code;
                  return (
                    <AppPress
                      key={code}
                      disableAnimation
                      onPress={() => handleSelectQuickTable(code)}
                      style={[styles.quickTableChip, active && styles.quickTableChipActive]}>
                      <AppText
                        variant="h3"
                        weight="bold"
                        color={active ? 'inverted' : undefined}
                        numberOfLines={1}>
                        {code}
                      </AppText>
                    </AppPress>
                  );
                })}
          </View>
        </View>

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
              size="lg"
              onPress={() => setStaffCode(userStaffCode)}
            />
          </View>
        ) : null}

        {forceMode ? (
          <View style={styles.forceModeBanner}>
            <AppText variant="body" weight="bold" color="error">
              {t('device_bind.force_mode_title')}
            </AppText>
            <AppText variant="bodySm" color="secondary">
              {t('device_bind.force_mode_desc')}
            </AppText>
          </View>
        ) : null}

        {conflictMessage ? (
          <View style={styles.conflictBanner}>
            <AppText variant="bodySm" weight="semibold" color="warning">
              {conflictMessage}
            </AppText>
            {!forceMode ? (
              <AppButton
                title={t('device_bind.force_takeover_cta')}
                size="md"
                color={theme.warning}
                onPress={handleEnableForceTakeover}
              />
            ) : null}
          </View>
        ) : null}
      </View>

      <View style={styles.dualRow}>
        <AppButton
          title={forceMode ? t('device_bind.confirm_force_cta') : t('device_bind.submit_cta')}
          size="lg"
          color={forceMode ? theme.error : theme.primary}
          onPress={() => handleBind(forceMode)}
          style={[styles.flexBtn, styles.bigSubmitBtn]}
        />
        {forceMode ? (
          <AppButton
            title={t('common.cancel')}
            size="lg"
            color={theme.info}
            onPress={() => setForceMode(false)}
            style={styles.bigSubmitBtn}
          />
        ) : null}
      </View>
    </>
  );

  const posterGuideContent = (
    <LinearGradient
      colors={posterColors}
      start={GRAD_START}
      end={GRAD_END}
      style={styles.posterGlassCard}>
      <View style={styles.posterHeroCenter}>
        <View style={styles.posterCodePill}>
          <AppText variant="label" weight="bold" color="primary">
            {t('device_bind.table_badge_caption')}
          </AppText>
        </View>
        <AppText style={styles.posterCodeText} numberOfLines={1}>
          {displayCode}
        </AppText>
      </View>

      <View style={styles.guideBox}>
        <AppText variant="h3">{t('device_bind.forgot_code_title')}</AppText>
        <AppText variant="body" color="secondary">
          {t('device_bind.forgot_code_step1')}
        </AppText>
        <AppText variant="body" color="secondary">
          {t('device_bind.forgot_code_step2')}
        </AppText>
        {!isAuthenticated ? (
          <AppButton
            title={t('device_bind.login_to_fill_cta')}
            size="lg"
            color={theme.info}
            onPress={() => NavigationService.navigate('LoginScreen')}
          />
        ) : null}
      </View>

      <View style={styles.deviceMetaBox}>
        <AppText variant="label" color="secondary">
          {t('device_bind.device_identity_label')}
        </AppText>
        <AppText variant="subtitle" weight="bold">
          {identity.deviceName}
        </AppText>
        <AppText variant="caption" color="secondary" numberOfLines={1}>
          ID: {identity.deviceId}
        </AppText>
      </View>
    </LinearGradient>
  );

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader title={t('device_bind.title')} subtitle={t('device_bind.subtitle')} />

        {isTabletLandscape ? (
          <View style={styles.landscapeRoot}>
            <View style={styles.landscapeLeftCol}>
              <LinearGradient
                colors={glassCardColors}
                start={GRAD_START}
                end={GRAD_END}
                style={styles.glassFormCard}>
                {formCardContent}
              </LinearGradient>
            </View>
            <View style={styles.landscapeRightCol}>{posterGuideContent}</View>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <LinearGradient
              colors={glassCardColors}
              start={GRAD_START}
              end={GRAD_END}
              style={styles.phoneCard}>
              {formCardContent}
            </LinearGradient>
            {posterGuideContent}
          </ScrollView>
        )}
      </View>
    </AppScreen>
  );
};

export default memo(DeviceBindScreen);
