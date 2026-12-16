import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, type StaticScreenProps } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppPress from '@/components/ui/appPress/AppPress';
import AppText from '@/components/ui/appText/AppText';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import OrderDetailItemCard from '../components/order/OrderDetailItemCard';
import OrderSummaryCard from '../components/order/OrderSummaryCard';
import OrderFilterHeader, { type OrderItemFilter } from '../components/order/OrderFilterHeader';
import VietQrSheet from '../components/order/VietQrSheet';
import { toast, useAlertStore } from '@/components/ui/alert/useAlertStore';
import { GlobalLoading } from '@/store/useLoadingStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useRealtimeReload } from '@/features/realtime';
import { useStyles } from '@/theme/useStyles';
import { useResponsive } from '@/theme/Responsive';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { normalizeApiError } from '@/api/apiClient';
import type { KitchenItemStatus, OrderItemResponse, OrderResponse } from '@/api/types';
import NavigationService from '@/navigation/NavigationService';
import useRenderLog from '@/hooks/useRenderLog';
import { guestApi } from '../api/guestApi';
import { useGuestOrderStore } from '../store/useGuestOrderStore';
import { isSameOrderSnapshot } from '../utils/snapshotEquality';
import { createOrderDetailStyles } from './OrderDetailScreen.styles';

type Props = StaticScreenProps<{
  orderId: number;
  staffMode?: boolean;
}>;

const FLASHLIST_STABLE_CONFIG = { disabled: true } as const;

const KITCHEN_PROGRESS_PRIORITY: Record<KitchenItemStatus, number> = {
  PENDING: 0,
  COOKING: 1,
  READY: 2,
  SERVED: 3,
};

const OrderDetailScreen: React.FC<Props> = ({ route }) => {
  const { orderId, staffMode = false } = route.params;
  const { t } = useTranslation();
  const styles = useStyles(createOrderDetailStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const { width, isTablet, isTabletLandscape } = useResponsive();
  const numColumns = isTabletLandscape && width >= 940 ? 2 : 1;

  const boundTable = useGuestOrderStore(state => state.boundTable);
  const boundTableId = boundTable?.id;
  const clearActiveOrder = useGuestOrderStore(state => state.clearActiveOrder);
  const clearStaffOrder = useGuestOrderStore(state => state.clearStaffOrder);
  const syncBoundTable = useGuestOrderStore(state => state.syncBoundTable);
  const userRole = useAuthStore(state => state.user?.role);
  const isManagerOrAdmin = userRole === 'ADMIN' || userRole === 'MANAGER';
  const canStaffCancelOrder =
    userRole === 'WAITER' ||
    userRole === 'CASHIER' ||
    userRole === 'MANAGER' ||
    userRole === 'ADMIN';

  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [itemFilter, setItemFilter] = useState<OrderItemFilter>('ALL');
  const [itemKeyword, setItemKeyword] = useState('');
  const [cancellingItemId, setCancellingItemId] = useState<number | null>(null);
  const [showVietQrSheet, setShowVietQrSheet] = useState(false);
  const hasLoadedRef = useRef(false);

  useRenderLog('OrderDetailScreen');

  const loadOrder = useCallback(
    async (fetchMode: 'initial' | 'refresh' | 'silent' = 'initial') => {
      if (fetchMode === 'refresh') {
        setIsRefreshing(true);
      } else if (fetchMode === 'initial') {
        setIsLoading(true);
      }
      try {
        const data = await guestApi.getOrderDetail(orderId);
        hasLoadedRef.current = true;
        setOrder(prev => (isSameOrderSnapshot(prev, data) ? prev : data));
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

  useFocusEffect(
    useCallback(() => {
      loadOrder(hasLoadedRef.current ? 'silent' : 'initial');
    }, [loadOrder]),
  );

  useRealtimeReload(
    [
      'ORDER_CREATED',
      'ORDER_ITEM_ADDED',
      'ORDER_ITEM_CANCELLED',
      'ORDER_CANCELLED',
      'PAYMENT_REQUESTED',
      'PAYMENT_COMPLETED',
    ],
    () => {
      loadOrder('silent');
    },
  );

  const itemProgress = useMemo(() => {
    const items = order?.items ?? [];
    let total = 0;
    let served = 0;
    let unservedCount = 0;
    let servedCount = 0;
    for (const entry of items) {
      total += entry.quantity;
      if (entry.kitchenStatus === 'SERVED') {
        served += entry.quantity;
        servedCount += 1;
      } else {
        unservedCount += 1;
      }
    }
    return {
      total,
      served,
      totalEntries: items.length,
      unservedCount,
      servedCount,
    };
  }, [order]);

  const filteredSortedItems = useMemo(() => {
    const items = order?.items ?? [];
    if (items.length === 0) return [];
    const q = itemKeyword.trim().toLowerCase();

    return items
      .filter(entry => {
        const status = entry.kitchenStatus ?? 'PENDING';
        if (itemFilter === 'UNSERVED' && status === 'SERVED') return false;
        if (itemFilter === 'SERVED' && status !== 'SERVED') return false;
        if (q) {
          const nameMatch = entry.itemName.toLowerCase().includes(q);
          const noteMatch = entry.note ? entry.note.toLowerCase().includes(q) : false;
          if (!nameMatch && !noteMatch) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const rankA = KITCHEN_PROGRESS_PRIORITY[a.kitchenStatus ?? 'PENDING'] ?? 99;
        const rankB = KITCHEN_PROGRESS_PRIORITY[b.kitchenStatus ?? 'PENDING'] ?? 99;
        if (rankA !== rankB) return rankA - rankB;
        return a.id - b.id;
      });
  }, [itemFilter, itemKeyword, order?.items]);

  const handleOrderMore = useCallback(() => {
    NavigationService.navigate('MenuScreen', { staffMode });
  }, [staffMode]);

  const handleRequestPayment = useCallback(async () => {
    if (!order) return;
    if (order.paymentRequested) {
      setShowVietQrSheet(true);
      return;
    }
    GlobalLoading.show(t('table_detail.sending_payment_request'));
    try {
      const updated = await guestApi.requestPayment(order.id);
      setOrder(updated);
      toast.success(t('guest.payment_requested_success'));
      setShowVietQrSheet(true);
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      GlobalLoading.hide();
    }
  }, [order, t]);

  const allItemsPending = useMemo(
    () =>
      Boolean(
        order &&
          order.items.length > 0 &&
          order.items.every(entry => (entry.kitchenStatus ?? 'PENDING') === 'PENDING'),
      ),
    [order],
  );

  const canCancelOrder = Boolean(
    order?.status === 'OPEN' && allItemsPending && (canStaffCancelOrder || !staffMode),
  );

  const syncClosedOrderState = useCallback(
    async (updated: OrderResponse) => {
      if (updated.status === 'OPEN') return;
      if (staffMode) {
        clearStaffOrder();
      } else if (boundTableId === updated.tableId) {
        clearActiveOrder();
        try {
          const freshTable = await guestApi.getTableById(boundTableId);
          syncBoundTable(freshTable);
        } catch {
          // Best-effort refresh for bound table status
        }
      }
    },
    [boundTableId, clearActiveOrder, clearStaffOrder, staffMode, syncBoundTable],
  );

  const handleCancelOrderItem = useCallback(
    (item: OrderItemResponse) => {
      if (!order) return;
      useAlertStore.getState().showAlert({
        title: t('order_cancel.item_confirm_title'),
        content: t('order_cancel.item_confirm_desc', { name: item.itemName }),
        buttons: [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('order_cancel.confirm_cancel_item'),
            style: 'destructive',
            onPress: async () => {
              setCancellingItemId(item.id);
              try {
                const updated = await guestApi.cancelOrderItem(order.id, item.id);
                setOrder(prev => (isSameOrderSnapshot(prev, updated) ? prev : updated));
                await syncClosedOrderState(updated);
                toast.success(t('order_cancel.item_cancelled_success'));
              } catch (error) {
                const apiErr = normalizeApiError(error);
                if (apiErr.status === 409) {
                  toast.warning(apiErr.message || t('order_cancel.cooked_manager_only'));
                } else {
                  toast.error(apiErr.message);
                }
              } finally {
                setCancellingItemId(null);
              }
            },
          },
        ],
      });
    },
    [order, syncClosedOrderState, t],
  );

  const handleCancelOrder = useCallback(() => {
    if (!order || order.status !== 'OPEN') return;
    useAlertStore.getState().showAlert({
      title: t('order_cancel.order_confirm_title'),
      content: t('order_cancel.order_confirm_desc', { code: order.orderCode }),
      buttons: [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('order_cancel.confirm_cancel_order'),
          style: 'destructive',
          onPress: async () => {
            GlobalLoading.show(t('order_cancel.cancelling_order'));
            try {
              const updated = await guestApi.cancelOrder(order.id);
              setOrder(updated);
              await syncClosedOrderState(updated);
              toast.success(t('order_cancel.order_cancelled_success'));
            } catch (error) {
              const apiErr = normalizeApiError(error);
              if (apiErr.status === 409) {
                toast.warning(apiErr.message);
                loadOrder('silent');
              } else {
                toast.error(apiErr.message);
              }
            } finally {
              GlobalLoading.hide();
            }
          },
        },
      ],
    });
  }, [loadOrder, order, syncClosedOrderState, t]);

  const handleBackHome = useCallback(() => {
    NavigationService.navigate('HomeScreen');
  }, []);

  const formatNoteLabel = useCallback((note: string) => t('guest.note_prefix', { note }), [t]);

  const statusTone =
    order?.status === 'OPEN' ? 'warning' : order?.status === 'PAID' ? 'success' : 'error';

  const headerRightNode = useMemo(() => {
    const showBoundCode = !staffMode && Boolean(boundTable);
    const showClosedStatus = Boolean(order && order.status !== 'OPEN');
    if (!showBoundCode && !showClosedStatus) return undefined;
    const isLocked = boundTable?.status === 'LOCKED';

    return (
      <View style={styles.headerRightGroup}>
        {showBoundCode && boundTable ? (
          <View
            style={[styles.headerTableCodeBadge, isLocked && styles.headerTableCodeBadgeLocked]}>
            <AppText variant="caption" weight="bold" style={styles.headerTableCodeText}>
              {boundTable.code}
            </AppText>
          </View>
        ) : null}
        {showClosedStatus && order ? (
          <AppTag label={order.statusLabel} tone={statusTone} variant="soft" size="sm" />
        ) : null}
      </View>
    );
  }, [boundTable, order, staffMode, statusTone, styles]);

  const cancelItemLabel = t('order_cancel.cancel_item_short');
  const isOrderOpen = order?.status === 'OPEN';

  const renderItem = useCallback(
    ({ item, index }: { item: OrderItemResponse; index: number }) => {
      const itemStatus = item.kitchenStatus ?? 'PENDING';
      const canCancelThisItem = Boolean(
        isOrderOpen && (itemStatus === 'PENDING' || isManagerOrAdmin),
      );
      return (
        <OrderDetailItemCard
          item={item}
          index={index}
          isLandscapeGrid={numColumns > 1}
          isTablet={isTablet}
          canCancelItem={canCancelThisItem}
          isCancelling={cancellingItemId === item.id}
          cancelLabel={cancelItemLabel}
          notePrefix={formatNoteLabel}
          onCancelItem={handleCancelOrderItem}
          styles={styles}
        />
      );
    },
    [
      cancelItemLabel,
      cancellingItemId,
      formatNoteLabel,
      handleCancelOrderItem,
      isManagerOrAdmin,
      isOrderOpen,
      isTablet,
      numColumns,
      styles,
    ],
  );

  const getItemType = useCallback(
    (item: OrderItemResponse) => (item.note ? 'with_note' : 'plain'),
    [],
  );

  const keyExtractor = useCallback((item: OrderItemResponse) => String(item.id), []);

  const emptyItemsNode = (
    <EmptyState
      title={t('table_detail.no_matching_items_title')}
      description={t('table_detail.no_matching_items_desc')}
      actionLabel={t('guest.filter_all')}
      onAction={() => {
        setItemFilter('ALL');
        setItemKeyword('');
      }}
    />
  );

  const filterHeaderNode = order ? (
    <OrderFilterHeader
      totalItemsCount={order.items.length}
      servedQty={itemProgress.served}
      totalQty={itemProgress.total}
      totalEntries={itemProgress.totalEntries}
      unservedCount={itemProgress.unservedCount}
      servedCount={itemProgress.servedCount}
      itemFilter={itemFilter}
      itemKeyword={itemKeyword}
      isTablet={isTablet}
      isTabletLandscape={isTabletLandscape}
      onChangeFilter={setItemFilter}
      onChangeKeyword={setItemKeyword}
      styles={styles}
    />
  ) : null;

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader
          title={t('guest.order_detail_title')}
          subtitle={(!staffMode && boundTable ? boundTable.name : order?.tableName) ?? undefined}
          rightComponent={headerRightNode}
        />

        {isLoading ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator color={theme.primary} />
          </View>
        ) : !order ? (
          <EmptyState
            title={t('guest.order_not_found')}
            description={t('guest.order_not_found_desc')}
            actionLabel={t('guest.reload')}
            onAction={() => loadOrder('initial')}
          />
        ) : isTabletLandscape ? (
          <View style={styles.landscapeShell}>
            <View style={styles.landscapeLeft}>
              {filterHeaderNode}
              <FlashList
                data={filteredSortedItems}
                numColumns={numColumns}
                key={`od-land-${numColumns}`}
                keyExtractor={keyExtractor}
                renderItem={renderItem}
                getItemType={getItemType}
                maintainVisibleContentPosition={FLASHLIST_STABLE_CONFIG}
                drawDistance={600}
                scrollEventThrottle={8}
                contentContainerStyle={styles.landscapeListContent}
                refreshControl={
                  <RefreshControl
                    refreshing={isRefreshing}
                    onRefresh={() => loadOrder('refresh')}
                    tintColor={theme.primary}
                  />
                }
                ListEmptyComponent={emptyItemsNode}
              />
            </View>

            <View style={styles.landscapeRightPanel}>
              <OrderSummaryCard
                order={order}
                isTablet={isTablet}
                isTabletLandscape
                styles={styles}
              />
              <View style={styles.landscapeActions}>
                {order.status === 'OPEN' ? (
                  <AppButton
                    title={t('guest.add_more_items')}
                    size="md"
                    onPress={handleOrderMore}
                  />
                ) : null}
                {order.status === 'OPEN' ? (
                  <AppButton
                    title={
                      order.paymentRequested
                        ? t('vietqr.view_qr_cta')
                        : t('guest.request_payment_cta')
                    }
                    size="md"
                    color={order.paymentRequested ? theme.info : theme.warning}
                    onPress={handleRequestPayment}
                  />
                ) : null}
                {order.status === 'OPEN' && canCancelOrder ? (
                  <AppButton
                    title={t('order_cancel.cancel_order_cta')}
                    size="md"
                    color={theme.error}
                    onPress={handleCancelOrder}
                  />
                ) : null}
                <AppPress disableAnimation onPress={handleBackHome} style={styles.minimalHomeBtn}>
                  <AppText variant="bodySm" weight="semibold" color="secondary">
                    {t('guest.back_home')}
                  </AppText>
                </AppPress>
              </View>
            </View>
          </View>
        ) : (
          <>
            <FlashList
              data={filteredSortedItems}
              key="od-phone"
              keyExtractor={keyExtractor}
              renderItem={renderItem}
              getItemType={getItemType}
              maintainVisibleContentPosition={FLASHLIST_STABLE_CONFIG}
              drawDistance={600}
              scrollEventThrottle={8}
              contentContainerStyle={styles.scrollContent}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={() => loadOrder('refresh')}
                  tintColor={theme.primary}
                />
              }
              ListHeaderComponent={
                <View style={styles.phoneListHeader}>
                  <OrderSummaryCard
                    order={order}
                    isTablet={isTablet}
                    isTabletLandscape={false}
                    styles={styles}
                  />
                  {filterHeaderNode}
                </View>
              }
              ListEmptyComponent={emptyItemsNode}
            />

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
                {order.status === 'OPEN' ? (
                  <AppButton
                    title={
                      order.paymentRequested
                        ? t('vietqr.view_qr_cta')
                        : t('guest.request_payment_cta')
                    }
                    size={isTablet ? 'lg' : 'md'}
                    color={order.paymentRequested ? theme.info : theme.warning}
                    onPress={handleRequestPayment}
                    style={styles.footerBtn}
                  />
                ) : null}
                {order.status === 'OPEN' && canCancelOrder ? (
                  <AppButton
                    title={t('order_cancel.cancel_order_cta')}
                    size={isTablet ? 'lg' : 'md'}
                    color={theme.error}
                    onPress={handleCancelOrder}
                    style={styles.footerBtn}
                  />
                ) : null}
                <AppPress disableAnimation onPress={handleBackHome} style={styles.footerHomeBtn}>
                  <AppText variant="bodySm" weight="semibold" color="secondary">
                    {t('guest.back_home')}
                  </AppText>
                </AppPress>
              </View>
            </View>
          </>
        )}

        <VietQrSheet
          visible={showVietQrSheet}
          orderId={order?.id ?? null}
          orderCode={order?.orderCode}
          onClose={() => setShowVietQrSheet(false)}
        />
      </View>
    </AppScreen>
  );
};

export default memo(OrderDetailScreen);
