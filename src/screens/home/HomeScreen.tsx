import React, { memo, useCallback, useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppText from '@/components/ui/appText/AppText';
import AppButton from '@/components/ui/appButton/AppButton';
import AppPress from '@/components/ui/appPress/AppPress';
import AppTag from '@/components/ui/appTag/AppTag';
import AppAvatar from '@/components/ui/appAvatar/AppAvatar';
import { BUILD_VERSION, IS_DEV } from '@/env';
import { useAuthStore } from '@/store/useAuthStore';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useStyles } from '@/theme/useStyles';
import { vs } from '@/theme/Responsive';
import NavigationService from '@/navigation/NavigationService';
import { toast } from '@/components/ui/alert/useAlertStore';
import { useGuestOrderStore } from '@/features/guest';
import createStyles from './HomeScreen.styles';

const HomeScreen: React.FC = () => {
  const { t } = useTranslation();
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode] || ThemeTokens.light;

  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const user = useAuthStore(state => state.user);
  const clearSession = useAuthStore(state => state.clearSession);

  const selectedTable = useGuestOrderStore(state => state.selectedTable);
  const activeOrderId = useGuestOrderStore(state => state.activeOrderId);

  const headerTopStyle = useMemo(() => ({ paddingTop: insets.top + vs(12) }), [insets.top]);

  const canKitchen = user?.role === 'CHEF' || user?.role === 'MANAGER' || user?.role === 'ADMIN';
  const canCashier = user?.role === 'CASHIER' || user?.role === 'MANAGER' || user?.role === 'ADMIN';
  const canAdmin = user?.role === 'MANAGER' || user?.role === 'ADMIN';

  const handleLogout = useCallback(() => {
    clearSession();
    toast.success(t('auth.logout_success'));
  }, [clearSession, t]);

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.scrollContent, headerTopStyle]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <View style={styles.headerTitleWrap}>
            <AppText variant="h1">{t('restaurant.app_title')}</AppText>
            <AppText variant="bodySm" color="secondary">
              {t('restaurant.app_subtitle')}
            </AppText>
          </View>
          <AppTag
            label={t('settings.title')}
            tone="neutral"
            variant="soft"
            size="sm"
            onPress={() => NavigationService.navigate('SettingsScreen')}
          />
        </View>

        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <AppText variant="h2">{t('restaurant.guest_section_title')}</AppText>
            <AppTag
              label={t('restaurant.no_login_required')}
              tone="success"
              variant="soft"
              size="sm"
            />
          </View>
          <AppText variant="bodySm" color="secondary">
            {t('restaurant.guest_section_desc')}
          </AppText>

          {selectedTable ? (
            <View style={styles.activeOrderBox}>
              <View style={styles.activeOrderInfo}>
                <AppText variant="caption" color="secondary">
                  {t('restaurant.current_table')}
                </AppText>
                <AppText variant="body" weight="bold">
                  {selectedTable.name} ({selectedTable.area})
                </AppText>
              </View>
              {activeOrderId ? (
                <AppButton
                  title={t('guest.view_order_short')}
                  size="sm"
                  onPress={() =>
                    NavigationService.navigate('OrderDetailScreen', { orderId: activeOrderId })
                  }
                />
              ) : (
                <AppButton
                  title={t('restaurant.open_menu')}
                  size="sm"
                  onPress={() => NavigationService.navigate('MenuScreen')}
                />
              )}
            </View>
          ) : null}

          <AppButton
            title={t('restaurant.select_table_cta')}
            onPress={() => NavigationService.navigate('TableSelectionScreen')}
          />
        </View>

        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <AppText variant="h2">{t('restaurant.staff_section_title')}</AppText>
            {isAuthenticated && user ? (
              <AppTag label={user.role} tone="primary" variant="soft" size="sm" />
            ) : null}
          </View>

          {isAuthenticated && user ? (
            <>
              <View style={styles.staffCardHeader}>
                <AppAvatar name={user.fullName} size="md" status="online" />
                <View style={styles.staffInfo}>
                  <AppText variant="h3" numberOfLines={1}>
                    {user.fullName}
                  </AppText>
                  <AppText variant="caption" color="secondary">
                    @{user.username}
                  </AppText>
                </View>
                <AppButton
                  title={t('auth.logout_button')}
                  size="sm"
                  color={theme.error}
                  onPress={handleLogout}
                />
              </View>

              <View style={styles.roleGrid}>
                {canKitchen ? (
                  <AppPress
                    onPress={() => NavigationService.navigate('KitchenScreen')}
                    style={styles.roleTile}>
                    <AppText variant="h3">{t('kitchen.title')}</AppText>
                    <AppText variant="caption" color="secondary">
                      {t('kitchen.subtitle')}
                    </AppText>
                  </AppPress>
                ) : null}

                {canCashier ? (
                  <AppPress
                    onPress={() => NavigationService.navigate('CashierScreen')}
                    style={styles.roleTile}>
                    <AppText variant="h3">{t('cashier.title')}</AppText>
                    <AppText variant="caption" color="secondary">
                      {t('cashier.subtitle')}
                    </AppText>
                  </AppPress>
                ) : null}

                {canAdmin ? (
                  <AppPress
                    onPress={() => NavigationService.navigate('RevenueReportScreen')}
                    style={styles.roleTile}>
                    <AppText variant="h3">{t('admin.report_title')}</AppText>
                    <AppText variant="caption" color="secondary">
                      {t('admin.report_subtitle')}
                    </AppText>
                  </AppPress>
                ) : null}

                {canAdmin ? (
                  <AppPress
                    onPress={() => NavigationService.navigate('StaffManagementScreen')}
                    style={styles.roleTile}>
                    <AppText variant="h3">{t('admin.staff_title')}</AppText>
                    <AppText variant="caption" color="secondary">
                      {t('admin.staff_subtitle')}
                    </AppText>
                  </AppPress>
                ) : null}

                <AppPress
                  onPress={() => NavigationService.navigate('ProfileScreen')}
                  style={styles.roleTile}>
                  <AppText variant="h3">{t('auth.profile_title')}</AppText>
                  <AppText variant="caption" color="secondary">
                    {t('auth.profile_tile_desc')}
                  </AppText>
                </AppPress>

                <AppPress
                  onPress={() => NavigationService.navigate('ChangePasswordScreen')}
                  style={styles.roleTile}>
                  <AppText variant="h3">{t('auth.change_password_title')}</AppText>
                  <AppText variant="caption" color="secondary">
                    {t('auth.change_password_tile_desc')}
                  </AppText>
                </AppPress>
              </View>

              {!canKitchen && !canCashier && !canAdmin ? (
                <AppText variant="bodySm" color="secondary">
                  {t('restaurant.waiter_staff_hint')}
                </AppText>
              ) : null}
            </>
          ) : (
            <>
              <AppText variant="bodySm" color="secondary">
                {t('restaurant.staff_section_desc')}
              </AppText>
              <View style={styles.utilityRow}>
                <AppButton
                  title={t('restaurant.staff_login_cta')}
                  color={theme.info}
                  onPress={() => NavigationService.navigate('LoginScreen')}
                  style={styles.utilityBtn}
                />
                <AppButton
                  title={t('restaurant.staff_register_cta')}
                  onPress={() => NavigationService.navigate('RegisterScreen')}
                  style={styles.utilityBtn}
                />
              </View>
            </>
          )}
        </View>

        {__DEV__ || IS_DEV ? (
          <View style={styles.utilityRow}>
            <AppButton
              title={t('diagnostics.title')}
              size="sm"
              color={theme.info}
              onPress={() => NavigationService.navigate('FlightRecorderScreen')}
              style={styles.utilityBtn}
            />
          </View>
        ) : null}

        <View style={styles.footerVersion}>
          <AppText variant="caption" color="muted">
            {t('common.version', { version: BUILD_VERSION })}
          </AppText>
        </View>
      </ScrollView>
    </AppScreen>
  );
};

export default memo(HomeScreen);
