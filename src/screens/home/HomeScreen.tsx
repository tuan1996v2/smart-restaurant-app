import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import * as ExpoClipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppText from '@/components/ui/appText/AppText';
import AppButton from '@/components/ui/appButton/AppButton';
import AppPress from '@/components/ui/appPress/AppPress';
import AppTag from '@/components/ui/appTag/AppTag';
import AppAvatar from '@/components/ui/appAvatar/AppAvatar';
import { BUILD_VERSION } from '@/env';
import { useAuthStore } from '@/store/useAuthStore';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useStyles } from '@/theme/useStyles';
import { useResponsive, vs } from '@/theme/Responsive';
import NavigationService from '@/navigation/NavigationService';
import { toast } from '@/components/ui/alert/useAlertStore';
import { formatCurrency } from '@/utils/formatters';
import type { KitchenItemStatus, MenuItemResponse, OrderResponse } from '@/api/types';
import { authApi } from '@/features/auth';
import { BoundTableBanner, DishThumbnail, guestApi, useGuestOrderStore } from '@/features/guest';
import createStyles from './HomeScreen.styles';
import useRenderLog from '@/hooks/useRenderLog';

const LIGHT_KIOSK_GLASS = ['rgba(255, 255, 255, 0.72)', 'rgba(248, 250, 252, 0.88)'] as const;
const DARK_KIOSK_GLASS = ['rgba(15, 23, 42, 0.68)', 'rgba(15, 23, 42, 0.86)'] as const;

const KITCHEN_ORDER_PRIORITY: Record<KitchenItemStatus, number> = {
  PENDING: 0,
  COOKING: 1,
  READY: 2,
  SERVED: 3,
};

const getLiveOrderItemTone = (status?: KitchenItemStatus) => {
  switch (status) {
    case 'SERVED':
      return 'success' as const;
    case 'READY':
      return 'primary' as const;
    case 'COOKING':
      return 'warning' as const;
    default:
      return 'neutral' as const;
  }
};

const HomeScreen: React.FC = () => {
  const { t } = useTranslation();
  const isFocused = useIsFocused();
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { isTablet, isTabletLandscape } = useResponsive();
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode] || ThemeTokens.light;

  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const user = useAuthStore(state => state.user);
  const updateUser = useAuthStore(state => state.updateUser);
  const clearSession = useAuthStore(state => state.clearSession);

  const boundTable = useGuestOrderStore(state => state.boundTable);
  const activeOrderId = useGuestOrderStore(state => state.activeOrderId);
  const syncBoundTable = useGuestOrderStore(state => state.syncBoundTable);

  const [featuredDishes, setFeaturedDishes] = useState<MenuItemResponse[]>([]);
  const [liveOrder, setLiveOrder] = useState<OrderResponse | null>(null);

  const headerTopStyle = useMemo(() => ({ paddingTop: insets.top + vs(4) }), [insets.top]);
  const isGuestKioskMode = Boolean(boundTable) && !isAuthenticated;
  const isDark = mode === 'dark';

  useEffect(() => {
    if (!isFocused) return;

    if (isAuthenticated && !user?.staffCode) {
      authApi
        .getMyProfile()
        .then(profile => {
          updateUser({
            userId: profile.id,
            fullName: profile.fullName,
            phone: profile.phone,
            staffCode: profile.staffCode,
            role: profile.role,
          });
        })
        .catch(() => {});
    }

    if (!boundTable?.id) return;

    guestApi
      .getTableById(boundTable.id)
      .then(syncBoundTable)
      .catch(() => {});

    if (!isAuthenticated) {
      if (activeOrderId) {
        guestApi
          .getOrderDetail(activeOrderId)
          .then(setLiveOrder)
          .catch(() => setLiveOrder(null));
      } else {
        setLiveOrder(null);
        guestApi
          .searchMenuItems({ page: 0, size: isTablet ? 6 : 4 })
          .then(res => setFeaturedDishes(res.content))
          .catch(() => {});
      }
    }
  }, [
    activeOrderId,
    boundTable?.id,
    isAuthenticated,
    isFocused,
    isTablet,
    syncBoundTable,
    updateUser,
    user?.staffCode,
  ]);

  const handleCopyStaffCode = useCallback(async () => {
    if (!user?.staffCode) return;
    await ExpoClipboard.setStringAsync(user.staffCode);
    toast.success(t('auth.staff_code_copied', { code: user.staffCode }));
  }, [t, user?.staffCode]);

  const sortedLiveOrderItems = useMemo(() => {
    if (!liveOrder?.items) return [];
    return [...liveOrder.items].sort((a, b) => {
      const rankA = KITCHEN_ORDER_PRIORITY[a.kitchenStatus ?? 'PENDING'] ?? 99;
      const rankB = KITCHEN_ORDER_PRIORITY[b.kitchenStatus ?? 'PENDING'] ?? 99;
      if (rankA !== rankB) return rankA - rankB;
      return a.id - b.id;
    });
  }, [liveOrder?.items]);

  const liveOrderProgress = useMemo(() => {
    const items = liveOrder?.items ?? [];
    const total = items.reduce((sum, entry) => sum + entry.quantity, 0);
    const served = items
      .filter(entry => entry.kitchenStatus === 'SERVED')
      .reduce((sum, entry) => sum + entry.quantity, 0);
    return { total, served };
  }, [liveOrder?.items]);

  const canFloorMap =
    user?.role === 'WAITER' ||
    user?.role === 'CHEF' ||
    user?.role === 'CASHIER' ||
    user?.role === 'MANAGER' ||
    user?.role === 'ADMIN';
  const canKitchen = user?.role === 'CHEF' || user?.role === 'MANAGER' || user?.role === 'ADMIN';
  const canCashier = user?.role === 'CASHIER' || user?.role === 'MANAGER' || user?.role === 'ADMIN';
  const canAdmin = user?.role === 'MANAGER' || user?.role === 'ADMIN';

  const handleLogout = useCallback(() => {
    clearSession();
    toast.success(t('auth.logout_success'));
  }, [clearSession, t]);

  const isBoundTableLocked = boundTable?.status === 'LOCKED';
  useRenderLog('HomeScreen');

  const homeInnerContent = (
    <>
      <View style={styles.headerRow}>
        <View style={styles.headerTitleWrap}>
          <AppText variant="h1">{t('restaurant.app_title')}</AppText>
          <AppText variant={isTablet ? 'body' : 'bodySm'} color="secondary">
            {t('restaurant.app_subtitle')}
          </AppText>
        </View>
        <View style={styles.headerActions}>
          {isGuestKioskMode ? (
            <AppTag
              label={t('restaurant.staff_login_short')}
              tone="primary"
              variant="outline"
              size={isTablet ? 'lg' : 'sm'}
              onPress={() => NavigationService.navigate('LoginScreen')}
            />
          ) : null}
          <AppTag
            label={t('settings.title')}
            tone="neutral"
            variant="soft"
            size={isTablet ? 'lg' : 'sm'}
            onPress={() => NavigationService.navigate('SettingsScreen')}
          />
        </View>
      </View>

      <View style={isTabletLandscape ? styles.tabletDualRow : styles.sectionBody}>
        <View style={[styles.sectionCard, isTabletLandscape && styles.tabletPaneGuest]}>
          <View style={[styles.sectionBody, isTabletLandscape && styles.guestSectionBodyLandscape]}>
            {!(isTabletLandscape && boundTable) ? (
              <>
                <View style={styles.sectionHeader}>
                  <AppText variant="h2">{t('restaurant.guest_section_title')}</AppText>
                  <AppTag
                    label={boundTable ? boundTable.statusLabel : t('restaurant.no_login_required')}
                    tone={
                      isBoundTableLocked
                        ? 'error'
                        : boundTable?.status === 'OCCUPIED'
                        ? 'warning'
                        : 'success'
                    }
                    variant="soft"
                    size={isTablet ? 'md' : 'sm'}
                  />
                </View>
                <AppText variant={isTablet ? 'body' : 'bodySm'} color="secondary">
                  {t('restaurant.guest_kiosk_desc')}
                </AppText>
              </>
            ) : null}

            {boundTable ? (
              <BoundTableBanner
                table={boundTable}
                poster={isTabletLandscape}
                rightAction={
                  !isTabletLandscape && activeOrderId ? (
                    <AppButton
                      title={t('guest.view_order_short')}
                      size={isTablet ? 'md' : 'sm'}
                      onPress={() =>
                        NavigationService.navigate('OrderDetailScreen', {
                          orderId: activeOrderId,
                        })
                      }
                    />
                  ) : undefined
                }
              />
            ) : (
              <View style={styles.unboundBox}>
                <AppText variant={isTablet ? 'body' : 'bodySm'} weight="semibold">
                  {t('restaurant.ipad_unbound_title')}
                </AppText>
                <AppText variant="caption" color="secondary">
                  {t('restaurant.ipad_unbound_desc')}
                </AppText>
              </View>
            )}

            {isBoundTableLocked ? (
              <View style={styles.lockedBox}>
                <AppText variant="bodySm" weight="bold" color="error">
                  {t('table_detail.locked_banner_title')}
                </AppText>
                <AppText variant="caption" color="secondary">
                  {t('table_detail.locked_banner_desc')}
                </AppText>
              </View>
            ) : null}
          </View>

          {boundTable ? (
            isGuestKioskMode && isTabletLandscape ? (
              activeOrderId ? (
                <AppButton
                  title={t('guest.view_order_and_pay')}
                  size="lg"
                  color={theme.warning}
                  onPress={() =>
                    NavigationService.navigate('OrderDetailScreen', { orderId: activeOrderId })
                  }
                />
              ) : (
                <AppButton
                  title={t('device_bind.change_table_setup')}
                  size="lg"
                  color={theme.info}
                  onPress={() => NavigationService.navigate('DeviceBindScreen')}
                />
              )
            ) : (
              <View style={styles.utilityRow}>
                <AppButton
                  title={t('restaurant.open_menu')}
                  size={isTablet ? 'lg' : 'md'}
                  disabled={isBoundTableLocked}
                  onPress={() => NavigationService.navigate('MenuScreen')}
                  style={styles.utilityBtn}
                />
                {activeOrderId ? (
                  <AppButton
                    title={t('guest.view_order_and_pay')}
                    size={isTablet ? 'lg' : 'md'}
                    color={theme.warning}
                    onPress={() =>
                      NavigationService.navigate('OrderDetailScreen', { orderId: activeOrderId })
                    }
                    style={styles.utilityBtn}
                  />
                ) : (
                  <AppButton
                    title={t('device_bind.change_table_setup')}
                    size={isTablet ? 'lg' : 'md'}
                    color={theme.info}
                    onPress={() => NavigationService.navigate('DeviceBindScreen')}
                    style={styles.utilityBtn}
                  />
                )}
              </View>
            )
          ) : (
            <AppButton
              title={t('restaurant.setup_bound_table_cta')}
              size={isTablet ? 'lg' : 'md'}
              onPress={() => NavigationService.navigate('DeviceBindScreen')}
            />
          )}
        </View>

        {isGuestKioskMode ? (
          <View style={[styles.sectionCard, isTabletLandscape && styles.tabletPaneStaff]}>
            {activeOrderId && liveOrder ? (
              <>
                <View
                  style={[
                    styles.sectionBody,
                    isTabletLandscape && styles.guestSectionBodyLandscape,
                  ]}>
                  <View style={styles.sectionHeader}>
                    <View style={styles.headerTitleWrap}>
                      <AppText variant="h2">{t('restaurant.kiosk_live_order_title')}</AppText>
                      <AppText variant="caption" color="secondary">
                        {liveOrder.orderCode} •{' '}
                        {t('guest.ordered_items_title', { count: liveOrder.items.length })}
                      </AppText>
                    </View>
                    <AppTag
                      label={t('table_detail.served_summary', {
                        served: liveOrderProgress.served,
                        total: liveOrderProgress.total,
                      })}
                      tone={
                        liveOrderProgress.served === liveOrderProgress.total ? 'success' : 'warning'
                      }
                      variant="soft"
                      size={isTablet ? 'md' : 'sm'}
                    />
                  </View>

                  <ScrollView
                    style={[
                      styles.kioskOrderScroll,
                      !isTabletLandscape && styles.kioskOrderScrollCompact,
                    ]}
                    contentContainerStyle={styles.kioskOrderList}
                    nestedScrollEnabled
                    showsVerticalScrollIndicator>
                    {sortedLiveOrderItems.map(item => (
                      <View
                        key={item.id}
                        style={[
                          styles.kioskOrderItemRow,
                          item.kitchenStatus === 'SERVED' && styles.kioskOrderItemServed,
                        ]}>
                        <DishThumbnail
                          imageUrl={item.imageUrl}
                          fallbackLabel={item.itemName}
                          compact
                          style={styles.kioskOrderThumb}
                        />
                        <View style={styles.kioskOrderItemInfo}>
                          <AppText variant="body" weight="semibold" numberOfLines={2}>
                            {item.itemName} x{item.quantity}
                          </AppText>
                          <AppText variant="caption" color="secondary">
                            {formatCurrency(item.lineTotal)}
                            {item.note ? ` • ${item.note}` : ''}
                          </AppText>
                        </View>
                        {item.kitchenStatusLabel ? (
                          <AppTag
                            label={item.kitchenStatusLabel}
                            tone={getLiveOrderItemTone(item.kitchenStatus)}
                            variant="soft"
                            size="sm"
                          />
                        ) : null}
                      </View>
                    ))}
                  </ScrollView>
                </View>

                <View style={styles.sectionBody}>
                  <View style={styles.kioskTotalBar}>
                    <AppText variant="h3" color="secondary">
                      {t('guest.total_amount')}
                    </AppText>
                    <AppText variant="h1" color="primary">
                      {formatCurrency(liveOrder.totalAmount)}
                    </AppText>
                  </View>
                  {isTabletLandscape ? (
                    <AppButton
                      title={t('guest.add_more_items')}
                      size="lg"
                      disabled={isBoundTableLocked}
                      onPress={() => NavigationService.navigate('MenuScreen')}
                    />
                  ) : (
                    <View style={styles.utilityRow}>
                      <AppButton
                        title={t('guest.add_more_items')}
                        size={isTablet ? 'lg' : 'md'}
                        disabled={isBoundTableLocked}
                        onPress={() => NavigationService.navigate('MenuScreen')}
                        style={styles.utilityBtn}
                      />
                      <AppButton
                        title={t('guest.view_order_and_pay')}
                        size={isTablet ? 'lg' : 'md'}
                        color={theme.warning}
                        onPress={() =>
                          NavigationService.navigate('OrderDetailScreen', {
                            orderId: liveOrder.id,
                          })
                        }
                        style={styles.utilityBtn}
                      />
                    </View>
                  )}
                </View>
              </>
            ) : (
              <>
                <View style={styles.sectionBody}>
                  <View style={styles.sectionHeader}>
                    <View style={styles.headerTitleWrap}>
                      <AppText variant="h2">{t('restaurant.featured_dishes_title')}</AppText>
                      <AppText variant="caption" color="secondary">
                        {t('restaurant.featured_dishes_subtitle')}
                      </AppText>
                    </View>
                  </View>

                  {featuredDishes.length > 0 ? (
                    <View style={styles.kioskFeaturedGrid}>
                      {featuredDishes.map(dish => (
                        <AppPress
                          key={dish.id}
                          disabled={isBoundTableLocked}
                          onPress={() => NavigationService.navigate('MenuScreen')}
                          style={styles.kioskDishTile}>
                          <DishThumbnail
                            imageUrl={dish.imageUrl}
                            fallbackLabel={dish.code}
                            style={styles.kioskDishImage}
                          />
                          <LinearGradient
                            colors={isDark ? DARK_KIOSK_GLASS : LIGHT_KIOSK_GLASS}
                            style={styles.kioskDishGlass}>
                            <AppText variant="bodySm" weight="bold" numberOfLines={1}>
                              {dish.name}
                            </AppText>
                            <AppText variant="bodySm" weight="bold" color="primary">
                              {formatCurrency(dish.price)}
                            </AppText>
                          </LinearGradient>
                        </AppPress>
                      ))}
                    </View>
                  ) : (
                    <View style={styles.unboundBox}>
                      <AppText variant="bodySm" color="secondary">
                        {t('restaurant.kiosk_order_empty_hint')}
                      </AppText>
                    </View>
                  )}
                </View>

                <AppButton
                  title={t('restaurant.open_menu')}
                  size={isTablet ? 'lg' : 'md'}
                  disabled={isBoundTableLocked}
                  onPress={() => NavigationService.navigate('MenuScreen')}
                />
              </>
            )}
          </View>
        ) : (
          <View style={[styles.sectionCard, isTabletLandscape && styles.tabletPaneStaff]}>
            <View
              style={[styles.sectionBody, isTabletLandscape && styles.guestSectionBodyLandscape]}>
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
                        onPress={handleCopyStaffCode}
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
                      onPress={handleLogout}
                    />
                  </View>

                  <ScrollView
                    style={isTabletLandscape ? styles.staffRoleScroll : undefined}
                    showsVerticalScrollIndicator={false}>
                    <View style={styles.roleGrid}>
                      {canFloorMap ? (
                        <AppPress
                          onPress={() => NavigationService.navigate('TableSelectionScreen')}
                          style={styles.roleTile}>
                          <AppText variant="h3">{t('table_detail.floor_map_title')}</AppText>
                          <AppText variant={isTablet ? 'bodySm' : 'caption'} color="secondary">
                            {t('table_detail.floor_map_tile_desc')}
                          </AppText>
                        </AppPress>
                      ) : null}

                      {canKitchen ? (
                        <AppPress
                          onPress={() => NavigationService.navigate('KitchenScreen')}
                          style={styles.roleTile}>
                          <AppText variant="h3">{t('kitchen.title')}</AppText>
                          <AppText variant={isTablet ? 'bodySm' : 'caption'} color="secondary">
                            {t('kitchen.subtitle')}
                          </AppText>
                        </AppPress>
                      ) : null}

                      {canCashier ? (
                        <AppPress
                          onPress={() => NavigationService.navigate('CashierScreen')}
                          style={styles.roleTile}>
                          <AppText variant="h3">{t('cashier.title')}</AppText>
                          <AppText variant={isTablet ? 'bodySm' : 'caption'} color="secondary">
                            {t('cashier.subtitle')}
                          </AppText>
                        </AppPress>
                      ) : null}

                      {canAdmin ? (
                        <AppPress
                          onPress={() => NavigationService.navigate('RevenueReportScreen')}
                          style={styles.roleTile}>
                          <AppText variant="h3">{t('admin.report_title')}</AppText>
                          <AppText variant={isTablet ? 'bodySm' : 'caption'} color="secondary">
                            {t('admin.report_subtitle')}
                          </AppText>
                        </AppPress>
                      ) : null}

                      {canAdmin ? (
                        <AppPress
                          onPress={() => NavigationService.navigate('StaffManagementScreen')}
                          style={styles.roleTile}>
                          <AppText variant="h3">{t('admin.staff_title')}</AppText>
                          <AppText variant={isTablet ? 'bodySm' : 'caption'} color="secondary">
                            {t('admin.staff_subtitle')}
                          </AppText>
                        </AppPress>
                      ) : null}

                      {canAdmin ? (
                        <AppPress
                          onPress={() => NavigationService.navigate('FloorManagementScreen')}
                          style={styles.roleTile}>
                          <AppText variant="h3">{t('floors.title')}</AppText>
                          <AppText variant={isTablet ? 'bodySm' : 'caption'} color="secondary">
                            {t('floors.tile_desc')}
                          </AppText>
                        </AppPress>
                      ) : null}

                      {canAdmin ? (
                        <AppPress
                          onPress={() => NavigationService.navigate('DeviceLogsScreen')}
                          style={styles.roleTile}>
                          <AppText variant="h3">{t('device_logs.title')}</AppText>
                          <AppText variant={isTablet ? 'bodySm' : 'caption'} color="secondary">
                            {t('device_logs.tile_desc')}
                          </AppText>
                        </AppPress>
                      ) : null}

                      <AppPress
                        onPress={() => NavigationService.navigate('ProfileScreen')}
                        style={styles.roleTile}>
                        <AppText variant="h3">{t('auth.profile_title')}</AppText>
                        <AppText variant={isTablet ? 'bodySm' : 'caption'} color="secondary">
                          {t('auth.profile_tile_desc')}
                        </AppText>
                      </AppPress>

                      <AppPress
                        onPress={() => NavigationService.navigate('ChangePasswordScreen')}
                        style={styles.roleTile}>
                        <AppText variant="h3">{t('auth.change_password_title')}</AppText>
                        <AppText variant={isTablet ? 'bodySm' : 'caption'} color="secondary">
                          {t('auth.change_password_tile_desc')}
                        </AppText>
                      </AppPress>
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
        )}
      </View>

      {/* {(__DEV__ || IS_DEV) && !isGuestKioskMode ? (
          <View style={styles.utilityRow}>
            <AppButton
              title={t('diagnostics.title')}
              size={isTablet ? 'md' : 'sm'}
              color={theme.info}
              onPress={() => NavigationService.navigate('FlightRecorderScreen')}
              style={styles.utilityBtn}
            />
          </View>
        ) : null} */}

      {!isGuestKioskMode ? (
        <View style={styles.footerVersion}>
          <AppText variant="caption" color="muted">
            {t('common.version', { version: BUILD_VERSION })}
          </AppText>
        </View>
      ) : null}
    </>
  );

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      {isTabletLandscape ? (
        <View style={[styles.container, styles.scrollContentLandscape, headerTopStyle]}>
          {homeInnerContent}
        </View>
      ) : (
        <ScrollView
          style={styles.container}
          contentContainerStyle={[styles.scrollContent, headerTopStyle]}
          showsVerticalScrollIndicator={false}>
          {homeInnerContent}
        </ScrollView>
      )}
    </AppScreen>
  );
};

export default memo(HomeScreen);
