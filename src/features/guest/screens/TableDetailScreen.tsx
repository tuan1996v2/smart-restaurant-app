import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { FlashList, type ListRenderItemInfo } from '@shopify/flash-list';
import type { StaticScreenProps } from '@react-navigation/native';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import TableHeroPanel from '../components/tableDetail/TableHeroPanel';
import TableOrderControls, {
  type TableOrderItemFilter,
} from '../components/tableDetail/TableOrderControls';
import TableOrderItemRow from '../components/tableDetail/TableOrderItemRow';
import TableAdminSheet from '../components/tableDetail/TableAdminSheet';
import EditTableSheet from '../components/tableDetail/EditTableSheet';
import TransferTableSheet from '../components/tableDetail/TransferTableSheet';
import RevokeDeviceSheet from '../components/tableDetail/RevokeDeviceSheet';
import VietQrSheet from '../components/order/VietQrSheet';
import { toast, useAlertStore } from '@/components/ui/alert/useAlertStore';
import { useRealtimeReload } from '@/features/realtime';
import { GlobalLoading } from '@/store/useLoadingStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useStyles } from '@/theme/useStyles';
import { useResponsive } from '@/theme/Responsive';
import { normalizeApiError } from '@/api/apiClient';
import type {
  FloorResponse,
  KitchenItemStatus,
  OrderItemResponse,
  OrderResponse,
  TableResponse,
  TableStatus,
} from '@/api/types';
import NavigationService from '@/navigation/NavigationService';
import useRenderLog from '@/hooks/useRenderLog';
import { kitchenApi } from '@/features/kitchen/api/kitchenApi';
import { guestApi } from '../api/guestApi';
import { useGuestOrderStore } from '../store/useGuestOrderStore';
import {
  isSameFloorsList,
  isSameOrderSnapshot,
  isSameTableSnapshot,
} from '../utils/snapshotEquality';
import { createTableDetailStyles } from './TableDetailScreen.styles';

type Props = StaticScreenProps<{
  tableId: number;
}>;

const FLASHLIST_STABLE_CONFIG = { disabled: true } as const;

const TABLE_STATUS_LABELS = {
  AVAILABLE: 'guest.table_available',
  OCCUPIED: 'guest.table_occupied',
  RESERVED: 'guest.table_reserved',
} as const;

const STATUS_SORT_PRIORITY: Record<KitchenItemStatus, number> = {
  PENDING: 0,
  COOKING: 0,
  READY: 0,
  SERVED: 1,
};

const TableDetailScreen: React.FC<Props> = ({ route }) => {
  const { tableId } = route.params;
  const { t } = useTranslation();
  const hasLoadedRef = useRef(false);
  const styles = useStyles(createTableDetailStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const { width, isTablet, isTabletLandscape } = useResponsive();
  const numItemColumns = isTabletLandscape && width >= 940 ? 2 : 1;

  const user = useAuthStore(state => state.user);
  const boundTableId = useGuestOrderStore(state => state.boundTable?.id);
  const unbindTable = useGuestOrderStore(state => state.unbindTable);
  const syncBoundTable = useGuestOrderStore(state => state.syncBoundTable);
  const startStaffOrder = useGuestOrderStore(state => state.startStaffOrder);

  const [table, setTable] = useState<TableResponse | null>(null);
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [floors, setFloors] = useState<FloorResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [updatingItemId, setUpdatingItemId] = useState<number | null>(null);
  const [isUpdatingTableStatus, setIsUpdatingTableStatus] = useState(false);
  const [isBatchServing, setIsBatchServing] = useState(false);

  const [itemFilter, setItemFilter] = useState<TableOrderItemFilter>('ALL');
  const [itemKeyword, setItemKeyword] = useState('');

  const [showAdminSheet, setShowAdminSheet] = useState(false);
  const [showEditSheet, setShowEditSheet] = useState(false);
  const [showTransferSheet, setShowTransferSheet] = useState(false);
  const [showRevokeSheet, setShowRevokeSheet] = useState(false);
  const [showVietQrSheet, setShowVietQrSheet] = useState(false);

  useRenderLog('TableDetailScreen');

  const role = user?.role;
  const isManagerOrAdmin = role === 'ADMIN' || role === 'MANAGER';
  const canOperateTable =
    role === 'WAITER' || role === 'CASHIER' || role === 'MANAGER' || role === 'ADMIN';
  const canKitchenCook = role === 'CHEF' || role === 'MANAGER' || role === 'ADMIN';
  const canServeDish =
    role === 'WAITER' || role === 'CASHIER' || role === 'MANAGER' || role === 'ADMIN';
  const canCheckout = role === 'CASHIER' || role === 'MANAGER' || role === 'ADMIN';
  const canBindIpad = role === 'WAITER' || role === 'MANAGER' || role === 'ADMIN';

  const loadDetail = useCallback(
    async (fetchMode: 'initial' | 'refresh' | 'silent' = 'initial') => {
      if (fetchMode === 'refresh') {
        setIsRefreshing(true);
      } else if (fetchMode === 'initial') {
        setIsLoading(true);
      }
      try {
        const [tableData, floorList] = await Promise.all([
          guestApi.getTableById(tableId),
          guestApi.getFloors().catch(() => [] as FloorResponse[]),
        ]);

        let orderIdToLoad = tableData.activeOrderId ?? null;
        if (!orderIdToLoad && tableData.status === 'OCCUPIED') {
          const openOrder = await guestApi.findOpenOrderByTable(tableId);
          orderIdToLoad = openOrder?.id ?? null;
        }

        const orderData = orderIdToLoad ? await guestApi.getOrderDetail(orderIdToLoad) : null;

        if (boundTableId === tableData.id) {
          syncBoundTable(tableData);
        }

        setTable(prev => (isSameTableSnapshot(prev, tableData) ? prev : tableData));
        if (floorList.length > 0) {
          setFloors(prev => (isSameFloorsList(prev, floorList) ? prev : floorList));
        }
        setOrder(prev => (isSameOrderSnapshot(prev, orderData) ? prev : orderData));
        hasLoadedRef.current = true;
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [boundTableId, syncBoundTable, tableId],
  );

  useFocusEffect(
    useCallback(() => {
      loadDetail(hasLoadedRef.current ? 'silent' : 'initial');
    }, [loadDetail]),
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
      loadDetail('silent');
    },
  );

  const itemStats = useMemo(() => {
    const items = order?.items ?? [];
    let totalQty = 0;
    let servedQty = 0;
    let readyCount = 0;
    let unservedCount = 0;
    let servedCount = 0;
    const readyIds: number[] = [];

    for (const entry of items) {
      const status = entry.kitchenStatus ?? 'PENDING';
      totalQty += entry.quantity;
      if (status === 'SERVED') {
        servedQty += entry.quantity;
        servedCount += 1;
      } else {
        unservedCount += 1;
        if (status === 'READY') {
          readyCount += 1;
          readyIds.push(entry.id);
        }
      }
    }

    return {
      total: totalQty,
      served: servedQty,
      remaining: Math.max(0, totalQty - servedQty),
      totalEntries: items.length,
      unservedCount,
      readyCount,
      servedCount,
      readyIds,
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
        if (itemFilter === 'READY' && status !== 'READY') return false;
        if (itemFilter === 'SERVED' && status !== 'SERVED') return false;
        if (q) {
          const nameMatch = entry.itemName.toLowerCase().includes(q);
          const noteMatch = entry.note ? entry.note.toLowerCase().includes(q) : false;
          if (!nameMatch && !noteMatch) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const rankA = STATUS_SORT_PRIORITY[a.kitchenStatus ?? 'PENDING'] ?? 99;
        const rankB = STATUS_SORT_PRIORITY[b.kitchenStatus ?? 'PENDING'] ?? 99;
        if (rankA !== rankB) return rankA - rankB;
        return a.id - b.id;
      });
  }, [itemFilter, itemKeyword, order?.items]);

  const handleOrderForTable = useCallback(() => {
    if (!table) return;
    startStaffOrder(table, order?.id ?? null);
    NavigationService.navigate('MenuScreen', { staffMode: true });
  }, [order?.id, startStaffOrder, table]);

  const handleChangeTableStatus = useCallback(
    async (nextStatus: TableStatus) => {
      if (!table || table.status === nextStatus || isUpdatingTableStatus) return;
      const previousTable = table;
      const labelKey =
        nextStatus === 'AVAILABLE' || nextStatus === 'OCCUPIED' || nextStatus === 'RESERVED'
          ? TABLE_STATUS_LABELS[nextStatus]
          : undefined;
      const nextStatusLabel = labelKey ? t(labelKey) : table.statusLabel;

      setIsUpdatingTableStatus(true);
      setTable(prev =>
        prev ? { ...prev, status: nextStatus, statusLabel: nextStatusLabel } : prev,
      );
      try {
        const updated = await guestApi.updateTableStatus(table.id, nextStatus);
        setTable(updated);
        if (boundTableId === updated.id) {
          syncBoundTable(updated);
        }
        toast.success(t('table_detail.status_updated', { status: updated.statusLabel }));
      } catch (error) {
        setTable(previousTable);
        toast.error(normalizeApiError(error).message);
      } finally {
        setIsUpdatingTableStatus(false);
      }
    },
    [boundTableId, isUpdatingTableStatus, syncBoundTable, t, table],
  );

  const handleToggleLockConfirm = useCallback(() => {
    if (!table) return;
    setShowAdminSheet(false);
    if (table.status === 'LOCKED') {
      handleChangeTableStatus('AVAILABLE');
      return;
    }
    useAlertStore.getState().showAlert({
      title: t('table_detail.lock_table_cta'),
      content: t('table_detail.lock_table_confirm', { name: table.name }),
      buttons: [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('table_detail.lock_table_cta'),
          style: 'destructive',
          onPress: () => handleChangeTableStatus('LOCKED'),
        },
      ],
    });
  }, [handleChangeTableStatus, t, table]);

  const handleRequestPayment = useCallback(async () => {
    if (!order) return;
    GlobalLoading.show(t('table_detail.sending_payment_request'));
    try {
      const updated = await guestApi.requestPayment(order.id);
      setOrder(updated);
      toast.success(t('guest.payment_requested_success'));
      await loadDetail('silent');
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      GlobalLoading.hide();
    }
  }, [loadDetail, order, t]);

  const handleItemTransition = useCallback(
    async (item: OrderItemResponse, nextStatus: KitchenItemStatus) => {
      setUpdatingItemId(item.id);
      try {
        const updated = await kitchenApi.updateItemStatus(item.id, nextStatus);
        setOrder(prev =>
          prev
            ? {
                ...prev,
                items: prev.items.map(entry =>
                  entry.id === updated.id ? { ...entry, ...updated } : entry,
                ),
              }
            : prev,
        );
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        setUpdatingItemId(null);
      }
    },
    [],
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
              setUpdatingItemId(item.id);
              try {
                const updated = await guestApi.cancelOrderItem(order.id, item.id);
                setOrder(prev => (isSameOrderSnapshot(prev, updated) ? prev : updated));
                toast.success(t('order_cancel.item_cancelled_success'));
              } catch (error) {
                const apiErr = normalizeApiError(error);
                if (apiErr.status === 409) {
                  toast.warning(apiErr.message || t('order_cancel.cooked_manager_only'));
                } else {
                  toast.error(apiErr.message);
                }
              } finally {
                setUpdatingItemId(null);
              }
            },
          },
        ],
      });
    },
    [order, t],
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
              await guestApi.cancelOrder(order.id);
              toast.success(t('order_cancel.order_cancelled_success'));
              await loadDetail('silent');
            } catch (error) {
              const apiErr = normalizeApiError(error);
              if (apiErr.status === 409) {
                toast.warning(apiErr.message);
                await loadDetail('silent');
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
  }, [loadDetail, order, t]);

  const handleServeAllReady = useCallback(async () => {
    if (itemStats.readyIds.length === 0) return;
    setIsBatchServing(true);
    try {
      const updatedList = await kitchenApi.updateBatchStatus(itemStats.readyIds, 'SERVED');
      const updatedById = new Map(updatedList.map(entry => [entry.id, entry]));
      setOrder(prev =>
        prev
          ? {
              ...prev,
              items: prev.items.map(entry => {
                const patched = updatedById.get(entry.id);
                return patched ? { ...entry, ...patched } : entry;
              }),
            }
          : prev,
      );
      toast.success(
        t('kitchen.batch_updated', {
          count: itemStats.readyIds.length,
          status: t('kitchen.status_served'),
        }),
      );
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      setIsBatchServing(false);
    }
  }, [itemStats.readyIds, t]);

  const handleBindThisIpad = useCallback(() => {
    if (!table) return;
    NavigationService.navigate('DeviceBindScreen', { tableCode: table.code });
  }, [table]);

  const handleDeleteTable = useCallback(() => {
    if (!table) return;
    setShowAdminSheet(false);
    useAlertStore.getState().showAlert({
      title: t('table_detail.delete_table_title'),
      content: t('table_detail.delete_table_confirm', { name: table.name }),
      buttons: [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('admin.delete_staff_button'),
          style: 'destructive',
          onPress: async () => {
            GlobalLoading.show(t('table_detail.deleting_table'));
            try {
              await guestApi.deleteTable(table.id);
              if (boundTableId === table.id) {
                unbindTable();
              }
              toast.success(t('table_detail.deleted_table_success'));
              NavigationService.back();
            } catch (error) {
              toast.error(normalizeApiError(error).message);
            } finally {
              GlobalLoading.hide();
            }
          },
        },
      ],
    });
  }, [boundTableId, t, table, unbindTable]);

  const handleTableUpdated = useCallback(
    (updated: TableResponse) => {
      setTable(updated);
      if (boundTableId === updated.id) {
        syncBoundTable(updated);
      }
    },
    [boundTableId, syncBoundTable],
  );

  const handleDeviceRevoked = useCallback(
    (updated: TableResponse) => {
      setTable(updated);
      if (boundTableId === updated.id) {
        unbindTable();
      }
    },
    [boundTableId, unbindTable],
  );

  const cookLabel = t('kitchen.action_cook');
  const readyLabel = t('kitchen.action_ready');
  const serveLabel = t('kitchen.action_serve');
  const cancelItemLabel = t('order_cancel.cancel_item_short');
  const isOrderOpen = order?.status === 'OPEN';
  const formatNoteLabel = useCallback((note: string) => t('guest.note_prefix', { note }), [t]);

  const renderOrderItem = useCallback(
    ({ item, extraData }: ListRenderItemInfo<OrderItemResponse>) => {
      const itemStatus = item.kitchenStatus ?? 'PENDING';
      const canCancelThisItem = Boolean(
        isOrderOpen && canOperateTable && (itemStatus === 'PENDING' || isManagerOrAdmin),
      );
      return (
        <TableOrderItemRow
          item={item}
          isLandscapeGrid={numItemColumns > 1}
          isUpdating={extraData === item.id}
          canKitchenCook={canKitchenCook}
          canServeDish={canServeDish}
          cookLabel={cookLabel}
          readyLabel={readyLabel}
          serveLabel={serveLabel}
          cancelItemLabel={cancelItemLabel}
          canCancelItem={canCancelThisItem}
          notePrefix={formatNoteLabel}
          onTransition={handleItemTransition}
          onCancelItem={handleCancelOrderItem}
          styles={styles}
        />
      );
    },
    [
      canKitchenCook,
      canOperateTable,
      canServeDish,
      cancelItemLabel,
      cookLabel,
      formatNoteLabel,
      handleCancelOrderItem,
      handleItemTransition,
      isManagerOrAdmin,
      isOrderOpen,
      numItemColumns,
      readyLabel,
      serveLabel,
      styles,
    ],
  );

  const getOrderItemType = useCallback(
    (item: OrderItemResponse) => {
      const status = item.kitchenStatus ?? 'PENDING';
      const hasAction =
        (status === 'PENDING' && canKitchenCook) ||
        (status === 'COOKING' && canKitchenCook) ||
        (status === 'READY' && canServeDish);
      return hasAction ? 'action' : 'static';
    },
    [canKitchenCook, canServeDish],
  );

  const keyExtractor = useCallback((item: OrderItemResponse) => String(item.id), []);

  const isBoundHere = table ? boundTableId === table.id : false;
  const canTransferTable = Boolean(
    canOperateTable && table && (table.status === 'OCCUPIED' || order?.status === 'OPEN'),
  );
  const showRequestBillTile = Boolean(
    order?.status === 'OPEN' && canOperateTable && !order.paymentRequested,
  );
  const showVietQrTile = Boolean(order?.status === 'OPEN' && canOperateTable);
  const allItemsPending = useMemo(
    () =>
      Boolean(
        order &&
          order.items.length > 0 &&
          order.items.every(entry => (entry.kitchenStatus ?? 'PENDING') === 'PENDING'),
      ),
    [order],
  );
  const showCancelOrderTile = Boolean(
    order?.status === 'OPEN' && canOperateTable && allItemsPending,
  );
  const showCheckoutTile = Boolean(order?.status === 'OPEN' && canCheckout);

  const heroPanelNode = table ? (
    <TableHeroPanel
      table={table}
      order={order}
      isTablet={isTablet}
      isBoundHere={isBoundHere}
      canOperateTable={canOperateTable}
      canTransferTable={canTransferTable}
      showRequestBillTile={showRequestBillTile}
      showCheckoutTile={showCheckoutTile}
      showVietQrTile={showVietQrTile}
      showCancelOrderTile={showCancelOrderTile}
      canBindIpad={canBindIpad}
      isManagerOrAdmin={isManagerOrAdmin}
      onOrderForTable={handleOrderForTable}
      onOpenTransfer={() => setShowTransferSheet(true)}
      onRequestPayment={handleRequestPayment}
      onOpenVietQr={() => setShowVietQrSheet(true)}
      onCancelOrder={handleCancelOrder}
      onChangeTableStatus={handleChangeTableStatus}
      onBindThisIpad={handleBindThisIpad}
      onOpenAdminSheet={() => setShowAdminSheet(true)}
      styles={styles}
    />
  ) : null;

  const orderControlsNode = order ? (
    <TableOrderControls
      itemsLength={order.items.length}
      servedQty={itemStats.served}
      totalQty={itemStats.total}
      remainingQty={itemStats.remaining}
      totalEntries={itemStats.totalEntries}
      unservedCount={itemStats.unservedCount}
      readyCount={itemStats.readyCount}
      servedCount={itemStats.servedCount}
      readyIdsCount={itemStats.readyIds.length}
      canServeDish={canServeDish}
      isBatchServing={isBatchServing}
      itemFilter={itemFilter}
      itemKeyword={itemKeyword}
      isTablet={isTablet}
      onChangeFilter={setItemFilter}
      onChangeKeyword={setItemKeyword}
      onServeAllReady={handleServeAllReady}
      styles={styles}
    />
  ) : null;

  const itemsEmptyComponent = table ? (
    order ? (
      <EmptyState
        title={t('table_detail.no_matching_items_title')}
        description={t('table_detail.no_matching_items_desc')}
        actionLabel={t('guest.filter_all')}
        onAction={() => {
          setItemFilter('ALL');
          setItemKeyword('');
        }}
      />
    ) : (
      <EmptyState
        title={t('table_detail.no_open_order_title')}
        description={t('table_detail.no_open_order_desc')}
        actionLabel={
          canOperateTable && table.status !== 'LOCKED'
            ? t('table_detail.create_order_for_table')
            : t('guest.reload')
        }
        onAction={
          canOperateTable && table.status !== 'LOCKED'
            ? handleOrderForTable
            : () => loadDetail('refresh')
        }
      />
    )
  ) : null;

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader
          title={table?.name ?? t('table_detail.title')}
          subtitle={table ? `${table.code} • ${table.area}` : undefined}
        />

        {isLoading ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator color={theme.primary} />
          </View>
        ) : !table ? (
          <EmptyState
            title={t('table_detail.not_found')}
            description={t('guest.order_not_found_desc')}
            actionLabel={t('guest.reload')}
            onAction={() => loadDetail('initial')}
          />
        ) : isTabletLandscape ? (
          <View style={styles.landscapeShell}>
            <ScrollView
              style={styles.landscapeLeftPanel}
              contentContainerStyle={styles.landscapeLeftContent}
              showsVerticalScrollIndicator={false}>
              {heroPanelNode}
            </ScrollView>

            <View style={styles.landscapeRightPanel}>
              {orderControlsNode}
              <FlashList
                data={filteredSortedItems}
                numColumns={numItemColumns}
                key={`td-land-${numItemColumns}`}
                keyExtractor={keyExtractor}
                renderItem={renderOrderItem}
                extraData={updatingItemId}
                getItemType={getOrderItemType}
                maintainVisibleContentPosition={FLASHLIST_STABLE_CONFIG}
                drawDistance={600}
                scrollEventThrottle={8}
                contentContainerStyle={styles.landscapeRightListContent}
                refreshControl={
                  <RefreshControl
                    refreshing={isRefreshing}
                    onRefresh={() => loadDetail('refresh')}
                    tintColor={theme.primary}
                  />
                }
                ListEmptyComponent={itemsEmptyComponent}
              />
            </View>
          </View>
        ) : (
          <FlashList
            data={filteredSortedItems}
            key="td-phone"
            keyExtractor={keyExtractor}
            renderItem={renderOrderItem}
            extraData={updatingItemId}
            getItemType={getOrderItemType}
            maintainVisibleContentPosition={FLASHLIST_STABLE_CONFIG}
            drawDistance={600}
            scrollEventThrottle={8}
            contentContainerStyle={styles.phoneListContent}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={() => loadDetail('refresh')}
                tintColor={theme.primary}
              />
            }
            ListHeaderComponent={
              <View style={styles.phoneListHeader}>
                {heroPanelNode}
                {orderControlsNode}
              </View>
            }
            ListEmptyComponent={itemsEmptyComponent}
          />
        )}

        <TableAdminSheet
          visible={showAdminSheet}
          table={table}
          onClose={() => setShowAdminSheet(false)}
          onOpenEdit={() => {
            setShowAdminSheet(false);
            setShowEditSheet(true);
          }}
          onToggleLock={handleToggleLockConfirm}
          onOpenRevoke={() => {
            setShowAdminSheet(false);
            setShowRevokeSheet(true);
          }}
          onDeleteTable={handleDeleteTable}
          styles={styles}
        />

        <EditTableSheet
          visible={showEditSheet}
          table={table}
          floors={floors}
          isTabletLandscape={isTabletLandscape}
          onClose={() => setShowEditSheet(false)}
          onUpdated={handleTableUpdated}
          styles={styles}
        />

        <TransferTableSheet
          visible={showTransferSheet}
          table={table}
          floors={floors}
          onClose={() => setShowTransferSheet(false)}
          styles={styles}
        />

        <RevokeDeviceSheet
          visible={showRevokeSheet}
          table={table}
          onClose={() => setShowRevokeSheet(false)}
          onRevoked={handleDeviceRevoked}
          styles={styles}
        />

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

export default memo(TableDetailScreen);
