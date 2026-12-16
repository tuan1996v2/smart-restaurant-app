import React, { memo, useCallback, useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import AppText from '@/components/ui/appText/AppText';
import AppPress from '@/components/ui/appPress/AppPress';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import { DishThumbnail } from '@/features/guest';
import { ThemeTokens } from '@/theme/Colors';
import { useThemeStore } from '@/store/useThemeStore';
import { formatCurrency } from '@/utils/formatters';
import NavigationService from '@/navigation/NavigationService';
import type { KitchenItemStatus, MenuItemResponse, OrderResponse } from '@/api/types';
import createStyles from '../HomeScreen.styles';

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

interface GuestKioskFeedPaneProps {
  activeOrderId: number | null;
  liveOrder: OrderResponse | null;
  featuredDishes: MenuItemResponse[];
  isBoundTableLocked: boolean;
  isTablet: boolean;
  isTabletLandscape: boolean;
  styles: ReturnType<typeof createStyles>;
}

const GuestKioskFeedPane: React.FC<GuestKioskFeedPaneProps> = ({
  activeOrderId,
  liveOrder,
  featuredDishes,
  isBoundTableLocked,
  isTablet,
  isTabletLandscape,
  styles,
}) => {
  const { t } = useTranslation();
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode] || ThemeTokens.light;
  const isDark = mode === 'dark';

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

  const handleOpenMenu = useCallback(() => {
    NavigationService.navigate('MenuScreen');
  }, []);

  return (
    <View style={[styles.sectionCard, isTabletLandscape && styles.tabletPaneStaff]}>
      {activeOrderId && liveOrder ? (
        <>
          <View style={[styles.sectionBody, isTabletLandscape && styles.guestSectionBodyLandscape]}>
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
                tone={liveOrderProgress.served === liveOrderProgress.total ? 'success' : 'warning'}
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
                onPress={handleOpenMenu}
              />
            ) : (
              <View style={styles.utilityRow}>
                <AppButton
                  title={t('guest.add_more_items')}
                  size={isTablet ? 'lg' : 'md'}
                  disabled={isBoundTableLocked}
                  onPress={handleOpenMenu}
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
                    disableAnimation
                    disabled={isBoundTableLocked}
                    onPress={handleOpenMenu}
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
            onPress={handleOpenMenu}
          />
        </>
      )}
    </View>
  );
};

export default memo(GuestKioskFeedPane);
