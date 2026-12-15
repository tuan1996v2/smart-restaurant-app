import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import type { StaticScreenProps } from '@react-navigation/native';
import { useIsFocused } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import { toast } from '@/components/ui/alert/useAlertStore';
import { GlobalLoading } from '@/store/useLoadingStore';
import { useStyles } from '@/theme/useStyles';
import { useResponsive } from '@/theme/Responsive';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { normalizeApiError } from '@/api/apiClient';
import type { KitchenItemStatus, OrderResponse } from '@/api/types';
import NavigationService from '@/navigation/NavigationService';
import { guestApi } from '../api/guestApi';
import { useGuestOrderStore } from '../store/useGuestOrderStore';
import BoundTableBanner from '../components/BoundTableBanner';
import { createOrderDetailStyles } from './OrderDetailScreen.styles';

type Props = StaticScreenProps<{
  orderId: number;
  staffMode?: boolean;
}>;

const getKitchenTone = (status?: KitchenItemStatus) => {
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

const OrderDetailScreen: React.FC<Props> = ({ route }) => {
  const { orderId, staffMode = false } = route.params;
  const { t } = useTranslation();
  const isFocused = useIsFocused();
  const styles = useStyles(createOrderDetailStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const { isTablet, isTabletLandscape } = useResponsive();

  const boundTable = useGuestOrderStore(state => state.boundTable);
  const boundTableId = boundTable?.id;
  const clearActiveOrder = useGuestOrderStore(state => state.clearActiveOrder);
  const clearStaffOrder = useGuestOrderStore(state => state.clearStaffOrder);

  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadOrder = useCallback(
    async (refresh = false) => {
      if (refresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      try {
        const data = await guestApi.getOrderDetail(orderId);
        setOrder(data);
        if (data.status !== 'OPEN') {
          if (staffMode) {
            clearStaffOrder();
          } else if (boundTableId === data.tableId) {
            clearActiveOrder();
          }
        }
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [boundTableId, clearActiveOrder, clearStaffOrder, orderId, staffMode],
  );

  useEffect(() => {
    if (isFocused) {
      loadOrder(false);
    }
  }, [isFocused, loadOrder]);

  const itemProgress = useMemo(() => {
    const items = order?.items ?? [];
    const total = items.reduce((sum, entry) => sum + entry.quantity, 0);
    const served = items
      .filter(entry => entry.kitchenStatus === 'SERVED')
      .reduce((sum, entry) => sum + entry.quantity, 0);
    return { total, served };
  }, [order]);

  const handleOrderMore = useCallback(() => {
    NavigationService.navigate('MenuScreen', { staffMode });
  }, [staffMode]);

  const handleRequestPayment = useCallback(async () => {
    if (!order || order.paymentRequested) return;
    GlobalLoading.show(t('table_detail.sending_payment_request'));
    try {
      const updated = await guestApi.requestPayment(order.id);
      setOrder(updated);
      toast.success(t('guest.payment_requested_success'));
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      GlobalLoading.hide();
    }
  }, [order, t]);

  const handleBackHome = useCallback(() => {
    NavigationService.navigate('HomeScreen');
  }, []);

  const statusTone =
    order?.status === 'OPEN' ? 'warning' : order?.status === 'PAID' ? 'success' : 'error';

  const summaryCardNode = order ? (
    <View style={styles.summaryCard}>
      <View style={styles.rowBetween}>
        <AppText variant={isTablet ? 'h2' : 'h3'}>{order.orderCode}</AppText>
        <AppTag
          label={order.statusLabel}
          tone={statusTone}
          variant="soft"
          size={isTablet ? 'md' : 'sm'}
        />
      </View>

      <View style={styles.rowBetween}>
        <AppText variant={isTablet ? 'body' : 'bodySm'} color="secondary">
          {t('guest.table_label')}
        </AppText>
        <AppText variant={isTablet ? 'body' : 'bodySm'} weight="semibold">
          {order.tableName || `#${order.tableId}`}
        </AppText>
      </View>

      {order.createdAt ? (
        <View style={styles.rowBetween}>
          <AppText variant={isTablet ? 'body' : 'bodySm'} color="secondary">
            {t('guest.created_at')}
          </AppText>
          <AppText variant={isTablet ? 'body' : 'bodySm'} weight="semibold">
            {formatDate(order.createdAt, 'DD/MM/YYYY HH:mm')}
          </AppText>
        </View>
      ) : null}

      {order.paymentRequested && order.status === 'OPEN' ? (
        <View style={styles.paymentRequestedBanner}>
          <AppText variant="bodySm" weight="bold" color="warning">
            {t('guest.payment_requested_banner_title')}
          </AppText>
          <AppText variant="caption" color="secondary">
            {t('guest.payment_requested_banner_desc')}
          </AppText>
        </View>
      ) : null}

      <View style={styles.divider} />

      <View style={styles.rowBetween}>
        <AppText variant={isTablet ? 'h3' : 'body'} weight="semibold">
          {t('guest.total_amount')}
        </AppText>
        <AppText variant={isTablet ? 'h1' : 'h2'} color="primary">
          {formatCurrency(order.totalAmount)}
        </AppText>
      </View>
    </View>
  ) : null;

  const itemsNodes = order ? (
    <>
      <View style={styles.rowBetween}>
        <AppText variant={isTablet ? 'h2' : 'h3'} style={styles.sectionTitle}>
          {t('guest.ordered_items_title', { count: order.items.length })}
        </AppText>
        <AppTag
          label={t('table_detail.served_summary', {
            served: itemProgress.served,
            total: itemProgress.total,
          })}
          tone={itemProgress.served === itemProgress.total ? 'success' : 'warning'}
          variant="soft"
          size={isTablet ? 'md' : 'sm'}
        />
      </View>

      <View style={isTabletLandscape ? styles.landscapeItemsGrid : undefined}>
        {order.items.map(item => (
          <View
            key={item.id}
            style={[
              styles.itemCard,
              isTabletLandscape && order.items.length > 1 && styles.landscapeItemCard,
              item.kitchenStatus === 'SERVED' && styles.itemCardServed,
            ]}>
            <View style={styles.rowBetween}>
              <AppText
                variant={isTablet ? 'h3' : 'body'}
                weight="semibold"
                style={styles.itemNameText}
                numberOfLines={2}>
                {item.itemName}
              </AppText>
              <AppText variant={isTablet ? 'h3' : 'body'} weight="bold" color="primary">
                {formatCurrency(item.lineTotal)}
              </AppText>
            </View>
            <View style={styles.rowBetween}>
              <AppText variant={isTablet ? 'bodySm' : 'caption'} color="secondary">
                {formatCurrency(item.unitPrice)} x {item.quantity}
              </AppText>
              {item.kitchenStatusLabel ? (
                <AppTag
                  label={item.kitchenStatusLabel}
                  tone={getKitchenTone(item.kitchenStatus)}
                  variant="soft"
                  size={isTablet ? 'md' : 'sm'}
                />
              ) : null}
            </View>
            {item.note ? (
              <AppText variant={isTablet ? 'bodySm' : 'caption'} color="secondary">
                {t('guest.note_prefix', { note: item.note })}
              </AppText>
            ) : null}
          </View>
        ))}
      </View>
    </>
  ) : null;

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader
          title={t('guest.order_detail_title')}
          subtitle={order?.orderCode ?? `#${orderId}`}
        />

        {!staffMode && boundTable ? <BoundTableBanner table={boundTable} compact /> : null}

        {isLoading ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator color={theme.primary} />
          </View>
        ) : !order ? (
          <EmptyState
            title={t('guest.order_not_found')}
            description={t('guest.order_not_found_desc')}
            actionLabel={t('guest.reload')}
            onAction={() => loadOrder(false)}
          />
        ) : isTabletLandscape ? (
          <View style={styles.landscapeShell}>
            <View style={styles.landscapeLeft}>
              <ScrollView
                contentContainerStyle={styles.landscapeListContent}
                refreshControl={
                  <RefreshControl
                    refreshing={isRefreshing}
                    onRefresh={() => loadOrder(true)}
                    tintColor={theme.primary}
                  />
                }
                showsVerticalScrollIndicator={false}>
                {itemsNodes}
              </ScrollView>
            </View>

            <View style={styles.landscapeRightPanel}>
              <View style={styles.landscapeRightTop}>{summaryCardNode}</View>
              <View style={styles.landscapeActions}>
                {order.status === 'OPEN' ? (
                  <AppButton
                    title={t('guest.add_more_items')}
                    size="lg"
                    onPress={handleOrderMore}
                  />
                ) : null}
                {order.status === 'OPEN' && !order.paymentRequested ? (
                  <AppButton
                    title={t('guest.request_payment_cta')}
                    size="lg"
                    color={theme.warning}
                    onPress={handleRequestPayment}
                  />
                ) : null}
                <AppButton
                  title={t('guest.back_home')}
                  size="lg"
                  color={theme.info}
                  onPress={handleBackHome}
                />
              </View>
            </View>
          </View>
        ) : (
          <>
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={() => loadOrder(true)}
                  tintColor={theme.primary}
                />
              }
              showsVerticalScrollIndicator={false}>
              {summaryCardNode}
              {itemsNodes}
            </ScrollView>

            <View style={styles.footerBar}>
              <View style={styles.footerInner}>
                {order.status === 'OPEN' ? (
                  <AppButton
                    title={t('guest.add_more_items')}
                    size={isTablet ? 'lg' : 'md'}
                    onPress={handleOrderMore}
                    style={styles.footerBtn}
                  />
                ) : null}
                {order.status === 'OPEN' && !order.paymentRequested ? (
                  <AppButton
                    title={t('guest.request_payment_cta')}
                    size={isTablet ? 'lg' : 'md'}
                    color={theme.warning}
                    onPress={handleRequestPayment}
                    style={styles.footerBtn}
                  />
                ) : null}
                <AppButton
                  title={t('guest.back_home')}
                  size={isTablet ? 'lg' : 'md'}
                  color={theme.info}
                  onPress={handleBackHome}
                  style={styles.footerBtn}
                />
              </View>
            </View>
          </>
        )}
      </View>
    </AppScreen>
  );
};

export default memo(OrderDetailScreen);
