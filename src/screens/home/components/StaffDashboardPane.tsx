import React, { memo, useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppText from '@/components/ui/appText/AppText';
import AppPress from '@/components/ui/appPress/AppPress';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import AppAvatar from '@/components/ui/appAvatar/AppAvatar';
import { ThemeTokens } from '@/theme/Colors';
import { useThemeStore } from '@/store/useThemeStore';
import NavigationService from '@/navigation/NavigationService';
import type { AuthUser } from '@/store/useAuthStore';
import createStyles from '../HomeScreen.styles';

interface StaffDashboardPaneProps {
  isAuthenticated: boolean;
  user: AuthUser | null;
  isTablet: boolean;
  isTabletLandscape: boolean;
  onCopyStaffCode: () => void;
  onLogout: () => void;
  styles: ReturnType<typeof createStyles>;
}

const StaffDashboardPane: React.FC<StaffDashboardPaneProps> = ({
  isAuthenticated,
  user,
  isTablet,
  isTabletLandscape,
  onCopyStaffCode,
  onLogout,
  styles,
}) => {
  const { t } = useTranslation();
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode] || ThemeTokens.light;

  const role = user?.role;
  const canFloorMap =
    role === 'WAITER' ||
    role === 'CHEF' ||
    role === 'CASHIER' ||
    role === 'MANAGER' ||
    role === 'ADMIN';
  const canKitchen = role === 'CHEF' || role === 'MANAGER' || role === 'ADMIN';
  const canCashier = role === 'CASHIER' || role === 'MANAGER' || role === 'ADMIN';
  const canAdmin = role === 'MANAGER' || role === 'ADMIN';
  const canMenuManage = role === 'CHEF' || role === 'MANAGER' || role === 'ADMIN';
  const canInventory = role === 'CHEF' || role === 'MANAGER' || role === 'ADMIN';

  const tiles = useMemo(() => {
    const items: Array<{ route: string; title: string; desc: string }> = [];
    if (canFloorMap) {
      items.push({
        route: 'TableSelectionScreen',
        title: t('table_detail.floor_map_title'),
        desc: t('table_detail.floor_map_tile_desc'),
      });
    }
    if (canKitchen) {
      items.push({
        route: 'KitchenScreen',
        title: t('kitchen.title'),
        desc: t('kitchen.subtitle'),
      });
    }
    if (canMenuManage) {
      items.push({
        route: 'MenuManagementScreen',
        title: t('menu_manage.title'),
        desc: t('menu_manage.tile_desc'),
      });
    }
    if (canInventory) {
      items.push({
        route: 'InventoryScreen',
        title: t('inventory.title'),
        desc: t('inventory.tile_desc'),
      });
    }
    if (canCashier) {
      items.push({
        route: 'CashierScreen',
        title: t('cashier.title'),
        desc: t('cashier.subtitle'),
      });
    }
    if (canAdmin) {
      items.push(
        {
          route: 'RevenueReportScreen',
          title: t('admin.report_title'),
          desc: t('admin.report_subtitle'),
        },
        {
          route: 'StaffManagementScreen',
          title: t('admin.staff_title'),
          desc: t('admin.staff_subtitle'),
        },
        {
          route: 'FloorManagementScreen',
          title: t('floors.title'),
          desc: t('floors.tile_desc'),
        },
        {
          route: 'DeviceLogsScreen',
          title: t('device_logs.title'),
          desc: t('device_logs.tile_desc'),
        },
      );
    }
    items.push(
      {
        route: 'ProfileScreen',
        title: t('auth.profile_title'),
        desc: t('auth.profile_tile_desc'),
      },
      {
        route: 'ChangePasswordScreen',
        title: t('auth.change_password_title'),
        desc: t('auth.change_password_tile_desc'),
      },
    );
    return items;
  }, [canAdmin, canCashier, canFloorMap, canInventory, canKitchen, canMenuManage, t]);

  return (
    <View style={[styles.sectionCard, isTabletLandscape && styles.tabletPaneStaff]}>
      <View style={[styles.sectionBody, isTabletLandscape && styles.guestSectionBodyLandscape]}>
        <View style={styles.sectionHeader}>
          <AppText variant="h2" style={styles.headerTitleWrap} numberOfLines={1}>
            {t('restaurant.staff_section_title')}
          </AppText>
          {isAuthenticated && user ? (
            <View style={styles.staffBadgeGroup}>
              {user.staffCode ? (
                <AppTag
                  label={t('restaurant.staff_code_pill', { code: user.staffCode })}
                  tone="success"
                  variant="soft"
                  size={isTablet ? 'md' : 'sm'}
                  onPress={onCopyStaffCode}
                />
              ) : null}
              <AppTag
                label={user.role}
                tone="primary"
                variant="soft"
                size={isTablet ? 'md' : 'sm'}
              />
            </View>
          ) : null}
        </View>

        {isAuthenticated && user ? (
          <>
            <View style={styles.staffCardHeader}>
              <AppAvatar name={user.fullName} size={isTablet ? 'lg' : 'md'} status="online" />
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
                size={isTablet ? 'md' : 'sm'}
                color={theme.error}
                onPress={onLogout}
              />
            </View>

            <ScrollView
              style={isTabletLandscape ? styles.staffRoleScroll : undefined}
              showsVerticalScrollIndicator={false}>
              <View style={styles.roleGrid}>
                {tiles.map(tile => (
                  <AppPress
                    key={tile.route}
                    disableAnimation
                    onPress={() => NavigationService.navigate(tile.route as never)}
                    style={styles.roleTile}>
                    <AppText variant="h3">{tile.title}</AppText>
                    <AppText variant={isTablet ? 'bodySm' : 'caption'} color="secondary">
                      {tile.desc}
                    </AppText>
                  </AppPress>
                ))}
              </View>
            </ScrollView>

            {!canFloorMap ? (
              <AppText variant="bodySm" color="secondary">
                {t('restaurant.waiter_staff_hint')}
              </AppText>
            ) : null}
          </>
        ) : (
          <AppText variant={isTablet ? 'body' : 'bodySm'} color="secondary">
            {t('restaurant.staff_section_desc')}
          </AppText>
        )}
      </View>

      {!isAuthenticated || !user ? (
        <View style={styles.utilityRow}>
          <AppButton
            title={t('restaurant.staff_login_cta')}
            size={isTablet ? 'lg' : 'md'}
            color={theme.info}
            onPress={() => NavigationService.navigate('LoginScreen')}
            style={styles.utilityBtn}
          />
          <AppButton
            title={t('restaurant.staff_register_cta')}
            size={isTablet ? 'lg' : 'md'}
            onPress={() => NavigationService.navigate('RegisterScreen')}
            style={styles.utilityBtn}
          />
        </View>
      ) : null}
    </View>
  );
};

export default memo(StaffDashboardPane);
