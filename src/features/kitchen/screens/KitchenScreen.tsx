import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppPress from '@/components/ui/appPress/AppPress';
import AppTag from '@/components/ui/appTag/AppTag';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import KitchenBatchCard from '../components/KitchenBatchCard';
import KitchenQueueCard from '../components/KitchenQueueCard';
import KitchenOrderCard from '../components/KitchenOrderCard';
import { toast } from '@/components/ui/alert/useAlertStore';
import { useStyles } from '@/theme/useStyles';
import { useResponsive } from '@/theme/Responsive';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useAuthStore } from '@/store/useAuthStore';
import { normalizeApiError } from '@/api/apiClient';
import type {
  KitchenBatchResponse,
  KitchenItemStatus,
  KitchenQueueItemResponse,
  OrderResponse,
} from '@/api/types';
import useRenderLog from '@/hooks/useRenderLog';
import {
  FLASHLIST_STABLE_CONFIG,
  isSameOrderSnapshot,
  mergeUniqueById,
} from '@/features/guest/utils/snapshotEquality';
import { useRealtimeReload } from '@/features/realtime';
import { kitchenApi } from '../api/kitchenApi';
import {
  canActForNextStatus,
  getKitchenTone,
  getStatusPriorityTier,
  KITCHEN_STATUS_ORDER,
  NEXT_STATUS,
} from '../utils/kitchenSorting';
import { createKitchenStyles } from './KitchenScreen.styles';

type KitchenViewMode = 'BATCHES' | 'QUEUE' | 'ORDERS';

const PAGE_SIZE = 20;

const isSameBatchesList = (a: KitchenBatchResponse[], b: KitchenBatchResponse[]): boolean => {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    const prev = a[i];
    const next = b[i];
    if (
      prev.menuItemId !== next.menuItemId ||
      prev.kitchenStatus !== next.kitchenStatus ||
      prev.totalQuantity !== next.totalQuantity ||
      prev.maxWaitMinutes !== next.maxWaitMinutes ||
      prev.items.length !== next.items.length
    ) {
      return false;
    }
    for (let j = 0; j < prev.items.length; j += 1) {
      if (
        prev.items[j].id !== next.items[j]?.id ||
        prev.items[j].quantity !== next.items[j]?.quantity ||
        prev.items[j].kitchenStatus !== next.items[j]?.kitchenStatus
      ) {
        return false;
      }
    }
  }
  return true;
};

const isSameQueueItemsList = (
  a: KitchenQueueItemResponse[],
  b: KitchenQueueItemResponse[],
): boolean => {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (
      a[i].id !== b[i].id ||
      a[i].kitchenStatus !== b[i].kitchenStatus ||
      a[i].quantity !== b[i].quantity ||
      a[i].waitMinutes !== b[i].waitMinutes
    ) {
      return false;
    }
  }
  return true;
};

const isSameOrdersList = (a: OrderResponse[], b: OrderResponse[]): boolean => {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (!isSameOrderSnapshot(a[i], b[i])) return false;
  }
  return true;
};

const KitchenScreen: React.FC = () => {
  const { t } = useTranslation();
  const loadedModesRef = useRef<Record<KitchenViewMode, boolean>>({
    BATCHES: false,
    QUEUE: false,
    ORDERS: false,
  });
  const isFetchingMoreRef = useRef(false);
  const styles = useStyles(createKitchenStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const { width, isTablet } = useResponsive();
  const numColumns = width >= 720 ? 2 : 1;

  const userRole = useAuthStore(state => state.user?.role);
  const canKitchenCook = userRole === 'CHEF' || userRole === 'MANAGER' || userRole === 'ADMIN';
  const canServeDish =
    userRole === 'WAITER' ||
    userRole === 'CASHIER' ||
    userRole === 'MANAGER' ||
    userRole === 'ADMIN';

  const [viewMode, setViewMode] = useState<KitchenViewMode>('BATCHES');
  const [statusFilter, setStatusFilter] = useState<KitchenItemStatus | undefined>(undefined);

  const [batches, setBatches] = useState<KitchenBatchResponse[]>([]);
  const [queueItems, setQueueItems] = useState<KitchenQueueItemResponse[]>([]);
  const [updatingBatchKey, setUpdatingBatchKey] = useState<string | null>(null);
  const [updatingItemId, setUpdatingItemId] = useState<number | null>(null);

  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [detailsMap, setDetailsMap] = useState<Record<number, OrderResponse>>({});
  const [expandedOrderIds, setExpandedOrderIds] = useState<Record<number, boolean>>({});
  const [loadingDetailId, setLoadingDetailId] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [isLast, setIsLast] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  useRenderLog('KitchenScreen');

  const statusLabels = useMemo<Record<KitchenItemStatus, string>>(
    () => ({
      PENDING: t('kitchen.status_pending'),
      COOKING: t('kitchen.status_cooking'),
      READY: t('kitchen.status_ready'),
      SERVED: t('kitchen.status_served'),
    }),
    [t],
  );

  const actionLabels = useMemo<Record<Exclude<KitchenItemStatus, 'PENDING'>, string>>(
    () => ({
      COOKING: t('kitchen.action_cook'),
      READY: t('kitchen.action_ready'),
      SERVED: t('kitchen.action_serve'),
    }),
    [t],
  );

  const formatWaitLabel = useCallback(
    (minutes: number) =>
      minutes <= 0 ? t('kitchen.wait_just_now') : t('kitchen.wait_minutes', { minutes }),
    [t],
  );

  const detailsMapRef = useRef<Record<number, OrderResponse>>(detailsMap);
  detailsMapRef.current = detailsMap;
  const expandedOrderIdsRef = useRef<Record<number, boolean>>(expandedOrderIds);
  expandedOrderIdsRef.current = expandedOrderIds;
  const ordersGenRef = useRef(0);
  const batchQueueGenRef = useRef(0);

  const fetchBatchesAndQueue = useCallback(
    async (fetchMode: 'initial' | 'refresh' | 'silent' = 'initial') => {
      const gen = ++batchQueueGenRef.current;
      if (fetchMode === 'refresh') {
        setIsRefreshing(true);
      } else if (fetchMode === 'initial') {
        setIsLoading(true);
      }
      try {
        if (viewMode === 'BATCHES') {
          const data = await kitchenApi.getBatches(statusFilter);
          if (gen !== batchQueueGenRef.current) return;
          loadedModesRef.current.BATCHES = true;
          setBatches(prev => (isSameBatchesList(prev, data) ? prev : data));
        } else if (viewMode === 'QUEUE') {
          const data = await kitchenApi.getQueue(statusFilter);
          if (gen !== batchQueueGenRef.current) return;
          loadedModesRef.current.QUEUE = true;
          setQueueItems(prev => (isSameQueueItemsList(prev, data) ? prev : data));
        }
      } catch (error) {
        if (gen === batchQueueGenRef.current) {
          toast.error(normalizeApiError(error).message);
        }
      } finally {
        if (gen === batchQueueGenRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [statusFilter, viewMode],
  );

  const fetchOpenOrders = useCallback(
    async (nextPage: number, modeType: 'initial' | 'refresh' | 'more' | 'silent') => {
      if (modeType === 'more') {
        if (isFetchingMoreRef.current) return;
        isFetchingMoreRef.current = true;
        setIsLoadingMore(true);
      } else {
        ordersGenRef.current += 1;
        isFetchingMoreRef.current = false;
        if (modeType === 'initial') {
          setIsLoading(true);
        } else if (modeType === 'refresh') {
          setIsRefreshing(true);
        }
      }

      const gen = ordersGenRef.current;

      try {
        const result = await kitchenApi.getOpenOrders(nextPage, PAGE_SIZE);
        if (gen !== ordersGenRef.current) return;

        const prevDetails = detailsMapRef.current;
        const loadedDetails: Record<number, OrderResponse> = {};
        const entriesToFetch =
          modeType === 'refresh' || modeType === 'initial'
            ? result.content
            : result.content.filter(entry => {
                const cached = prevDetails[entry.id];
                if (!cached) return true;
                return (
                  cached.status !== entry.status ||
                  cached.totalAmount !== entry.totalAmount ||
                  cached.items.length !== (entry.items?.length ?? cached.items.length) ||
                  !isSameOrderSnapshot(cached, entry)
                );
              });

        if (entriesToFetch.length > 0) {
          const detailResults = await Promise.allSettled(
            entriesToFetch.map(entry => kitchenApi.getOrderDetail(entry.id)),
          );
          if (gen !== ordersGenRef.current) return;
          for (const settled of detailResults) {
            if (settled.status === 'fulfilled') {
              loadedDetails[settled.value.id] = settled.value;
            }
          }
        }

        loadedModesRef.current.ORDERS = true;
        if (nextPage === 0) {
          setOrders(prev => (isSameOrdersList(prev, result.content) ? prev : result.content));
        } else {
          setOrders(prev => mergeUniqueById(prev, result.content));
        }
        setPage(result.page);
        setIsLast(result.last);

        const activeIds = new Set(result.content.map(entry => entry.id));
        const loadedKeys = Object.keys(loadedDetails);

        setDetailsMap(prev => {
          let changed = false;
          const next: Record<number, OrderResponse> = nextPage === 0 ? {} : { ...prev };

          if (nextPage === 0) {
            for (const entry of result.content) {
              if (loadedDetails[entry.id]) {
                next[entry.id] = loadedDetails[entry.id];
                if (!isSameOrderSnapshot(prev[entry.id], loadedDetails[entry.id])) {
                  changed = true;
                }
              } else if (prev[entry.id]) {
                next[entry.id] = prev[entry.id];
              }
            }
            if (Object.keys(prev).length !== Object.keys(next).length) {
              changed = true;
            }
          } else {
            for (const key of loadedKeys) {
              const id = Number(key);
              if (!isSameOrderSnapshot(prev[id], loadedDetails[id])) {
                next[id] = loadedDetails[id];
                changed = true;
              }
            }
          }

          return changed ? next : prev;
        });

        if (nextPage === 0) {
          const firstActionable =
            result.content.find(entry => {
              const detail = loadedDetails[entry.id] ?? prevDetails[entry.id];
              return detail?.items.some(i =>
                canActForNextStatus(
                  NEXT_STATUS[i.kitchenStatus ?? 'PENDING'],
                  canKitchenCook,
                  canServeDish,
                ),
              );
            }) ?? result.content[0];

          setExpandedOrderIds(prev => {
            const next: Record<number, boolean> = {};
            let changed = false;
            for (const idStr of Object.keys(prev)) {
              const id = Number(idStr);
              if (activeIds.has(id) && prev[id]) {
                next[id] = true;
              } else {
                changed = true;
              }
            }
            if (firstActionable && !next[firstActionable.id]) {
              next[firstActionable.id] = true;
              changed = true;
            }
            return changed ? next : prev;
          });
        }
      } catch (error) {
        if (gen === ordersGenRef.current) {
          toast.error(normalizeApiError(error).message);
        }
      } finally {
        if (modeType === 'more' && gen === ordersGenRef.current) {
          isFetchingMoreRef.current = false;
          setIsLoadingMore(false);
        } else if (gen === ordersGenRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
          setIsLoadingMore(false);
        }
      }
    },
    [canKitchenCook, canServeDish],
  );

  useFocusEffect(
    useCallback(() => {
      if (viewMode === 'ORDERS') {
        fetchOpenOrders(0, loadedModesRef.current.ORDERS ? 'silent' : 'initial');
      } else {
        fetchBatchesAndQueue(loadedModesRef.current[viewMode] ? 'silent' : 'initial');
      }
    }, [fetchBatchesAndQueue, fetchOpenOrders, viewMode]),
  );

  useRealtimeReload(
    ['ORDER_CREATED', 'ORDER_ITEM_ADDED', 'ORDER_ITEM_CANCELLED', 'ORDER_CANCELLED'],
    () => {
      if (viewMode === 'ORDERS') {
        fetchOpenOrders(0, 'silent');
      } else {
        fetchBatchesAndQueue('silent');
      }
    },
  );

  const handleRefresh = useCallback(() => {
    if (viewMode === 'ORDERS') {
      fetchOpenOrders(0, 'refresh');
    } else {
      fetchBatchesAndQueue('refresh');
    }
  }, [fetchBatchesAndQueue, fetchOpenOrders, viewMode]);

  const sortedBatches = useMemo(
    () =>
      [...batches].sort((a, b) => {
        const tierDiff =
          getStatusPriorityTier(a.kitchenStatus, canKitchenCook, canServeDish) -
          getStatusPriorityTier(b.kitchenStatus, canKitchenCook, canServeDish);
        if (tierDiff !== 0) return tierDiff;
        const statusDiff =
          KITCHEN_STATUS_ORDER[a.kitchenStatus] - KITCHEN_STATUS_ORDER[b.kitchenStatus];
        if (statusDiff !== 0) return statusDiff;
        if (b.maxWaitMinutes !== a.maxWaitMinutes) {
          return b.maxWaitMinutes - a.maxWaitMinutes;
        }
        return a.menuItemId - b.menuItemId;
      }),
    [batches, canKitchenCook, canServeDish],
  );

  const sortedQueueItems = useMemo(
    () =>
      [...queueItems].sort((a, b) => {
        const tierDiff =
          getStatusPriorityTier(a.kitchenStatus, canKitchenCook, canServeDish) -
          getStatusPriorityTier(b.kitchenStatus, canKitchenCook, canServeDish);
        if (tierDiff !== 0) return tierDiff;
        const statusDiff =
          KITCHEN_STATUS_ORDER[a.kitchenStatus] - KITCHEN_STATUS_ORDER[b.kitchenStatus];
        if (statusDiff !== 0) return statusDiff;
        if (b.waitMinutes !== a.waitMinutes) {
          return b.waitMinutes - a.waitMinutes;
        }
        return a.id - b.id;
      }),
    [canKitchenCook, canServeDish, queueItems],
  );

  const sortedOrders = useMemo(() => {
    const getOrderRank = (orderEntry: OrderResponse) => {
      const detail = detailsMap[orderEntry.id];
      const items = detail?.items ?? orderEntry.items ?? [];
      if (!detail && items.length === 0) return 1;
      let actionable = 0;
      let unserved = 0;
      for (const entry of items) {
        const status = entry.kitchenStatus ?? 'PENDING';
        if (status !== 'SERVED') unserved += 1;
        if (getStatusPriorityTier(status, canKitchenCook, canServeDish) === 0) actionable += 1;
      }
      if (actionable > 0) return 0;
      if (unserved > 0) return 1;
      return 2;
    };

    return [...orders].sort((a, b) => {
      const rankDiff = getOrderRank(a) - getOrderRank(b);
      if (rankDiff !== 0) return rankDiff;
      const timeA = a.createdAt ?? '';
      const timeB = b.createdAt ?? '';
      if (timeA !== timeB) return timeA.localeCompare(timeB);
      return a.id - b.id;
    });
  }, [canKitchenCook, canServeDish, detailsMap, orders]);

  const handleBatchTransition = useCallback(
    async (batch: KitchenBatchResponse) => {
      const nextStatus = NEXT_STATUS[batch.kitchenStatus];
      if (!nextStatus) return;
      const batchKey = `${batch.menuItemId}:${batch.kitchenStatus}`;
      const ids = batch.items.map(entry => entry.id);

      setUpdatingBatchKey(batchKey);
      try {
        await kitchenApi.updateBatchStatus(ids, nextStatus);
        toast.success(
          t('kitchen.batch_updated', {
            count: batch.totalQuantity,
            status: statusLabels[nextStatus],
          }),
        );
        await fetchBatchesAndQueue('silent');
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        setUpdatingBatchKey(null);
      }
    },
    [fetchBatchesAndQueue, statusLabels, t],
  );

  const handleSingleItemTransition = useCallback(
    async (itemId: number, currentStatus: KitchenItemStatus, orderId?: number) => {
      const nextStatus = NEXT_STATUS[currentStatus];
      if (!nextStatus) return;
      setUpdatingItemId(itemId);
      try {
        const updated = await kitchenApi.updateItemStatus(itemId, nextStatus);
        toast.success(t('kitchen.status_updated', { status: statusLabels[nextStatus] }));
        if (viewMode === 'ORDERS' && orderId) {
          setDetailsMap(prev => {
            const current = prev[orderId];
            if (!current) return prev;
            return {
              ...prev,
              [orderId]: {
                ...current,
                items: current.items.map(entry =>
                  entry.id === itemId ? { ...entry, ...updated, kitchenStatus: nextStatus } : entry,
                ),
              },
            };
          });
        } else {
          await fetchBatchesAndQueue('silent');
        }
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        setUpdatingItemId(null);
      }
    },
    [fetchBatchesAndQueue, statusLabels, t, viewMode],
  );

  const handleToggleExpand = useCallback(async (orderId: number) => {
    const willExpand = !expandedOrderIdsRef.current[orderId];
    setExpandedOrderIds(prev => ({ ...prev, [orderId]: willExpand }));

    if (willExpand && !detailsMapRef.current[orderId]) {
      setLoadingDetailId(orderId);
      try {
        const detail = await kitchenApi.getOrderDetail(orderId);
        setDetailsMap(prev => ({ ...prev, [orderId]: detail }));
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        setLoadingDetailId(null);
      }
    }
  }, []);

  const ordersExtraData = useMemo(
    () => ({ detailsMap, expandedOrderIds, loadingDetailId, updatingItemId }),
    [detailsMap, expandedOrderIds, loadingDetailId, updatingItemId],
  );

  const renderBatchItem = useCallback(
    ({ item }: { item: KitchenBatchResponse }) => {
      const batchKey = `${item.menuItemId}:${item.kitchenStatus}`;
      return (
        <KitchenBatchCard
          item={item}
          isUpdatingBatch={updatingBatchKey === batchKey}
          canKitchenCook={canKitchenCook}
          canServeDish={canServeDish}
          isTablet={isTablet}
          statusLabels={statusLabels}
          actionLabels={actionLabels}
          formatWaitLabel={formatWaitLabel}
          onBatchTransition={handleBatchTransition}
          onSingleTransition={handleSingleItemTransition}
          styles={styles}
        />
      );
    },
    [
      actionLabels,
      canKitchenCook,
      canServeDish,
      formatWaitLabel,
      handleBatchTransition,
      handleSingleItemTransition,
      isTablet,
      statusLabels,
      styles,
      updatingBatchKey,
    ],
  );

  const renderQueueItem = useCallback(
    ({ item }: { item: KitchenQueueItemResponse }) => (
      <KitchenQueueCard
        item={item}
        isUpdating={updatingItemId === item.id}
        canKitchenCook={canKitchenCook}
        canServeDish={canServeDish}
        isTablet={isTablet}
        statusLabels={statusLabels}
        actionLabels={actionLabels}
        formatWaitLabel={formatWaitLabel}
        onTransition={handleSingleItemTransition}
        styles={styles}
      />
    ),
    [
      actionLabels,
      canKitchenCook,
      canServeDish,
      formatWaitLabel,
      handleSingleItemTransition,
      isTablet,
      statusLabels,
      styles,
      updatingItemId,
    ],
  );

  const renderOrderItem = useCallback(
    ({ item }: { item: OrderResponse }) => {
      const detail = detailsMap[item.id];
      const orderUpdatingItemId =
        updatingItemId !== null && detail?.items.some(entry => entry.id === updatingItemId)
          ? updatingItemId
          : null;

      return (
        <KitchenOrderCard
          order={item}
          detail={detail}
          isExpanded={Boolean(expandedOrderIds[item.id])}
          isLoadingDetail={loadingDetailId === item.id}
          updatingItemId={orderUpdatingItemId}
          canKitchenCook={canKitchenCook}
          canServeDish={canServeDish}
          statusLabels={statusLabels}
          actionLabels={actionLabels}
          onToggleExpand={handleToggleExpand}
          onTransitionItem={handleSingleItemTransition}
          styles={styles}
        />
      );
    },
    [
      actionLabels,
      canKitchenCook,
      canServeDish,
      detailsMap,
      expandedOrderIds,
      handleSingleItemTransition,
      handleToggleExpand,
      loadingDetailId,
      statusLabels,
      styles,
      updatingItemId,
    ],
  );

  const getBatchItemType = useCallback(
    (item: KitchenBatchResponse) =>
      canActForNextStatus(NEXT_STATUS[item.kitchenStatus], canKitchenCook, canServeDish)
        ? 'action'
        : 'static',
    [canKitchenCook, canServeDish],
  );

  const getQueueItemType = useCallback(
    (item: KitchenQueueItemResponse) =>
      canActForNextStatus(NEXT_STATUS[item.kitchenStatus], canKitchenCook, canServeDish)
        ? 'action'
        : 'static',
    [canKitchenCook, canServeDish],
  );

  const getOrderItemType = useCallback(
    (item: OrderResponse) => (expandedOrderIds[item.id] ? 'expanded' : 'collapsed'),
    [expandedOrderIds],
  );

  const emptyComponent = isLoading ? (
    <View style={styles.footerLoader}>
      <ActivityIndicator color={theme.primary} />
    </View>
  ) : (
    <EmptyState
      title={t('kitchen.empty_title')}
      description={t('kitchen.empty_desc')}
      actionLabel={t('guest.reload')}
      onAction={handleRefresh}
    />
  );

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader title={t('kitchen.title')} subtitle={t('kitchen.subtitle')} />

        <View style={styles.controlsBar}>
          <View style={styles.modeTabsRow}>
            {(
              [
                { key: 'BATCHES', label: t('kitchen.tab_batches') },
                { key: 'QUEUE', label: t('kitchen.tab_queue') },
                { key: 'ORDERS', label: t('kitchen.tab_orders') },
              ] as const
            ).map(tab => {
              const active = viewMode === tab.key;
              return (
                <AppPress
                  key={tab.key}
                  disableAnimation
                  onPress={() => setViewMode(tab.key)}
                  style={[styles.modeTabBtn, active && styles.modeTabBtnActive]}>
                  <AppText
                    variant="bodySm"
                    weight={active ? 'bold' : 'semibold'}
                    color={active ? 'inverted' : undefined}
                    numberOfLines={1}>
                    {tab.label}
                  </AppText>
                </AppPress>
              );
            })}
          </View>

          {viewMode !== 'ORDERS' ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterChipsRow}>
              <AppTag
                label={t('guest.filter_all')}
                size="sm"
                variant="soft"
                tone="primary"
                selected={statusFilter === undefined}
                onPress={() => setStatusFilter(undefined)}
              />
              {(['PENDING', 'COOKING', 'READY'] as const).map(status => (
                <AppTag
                  key={status}
                  label={statusLabels[status]}
                  size="sm"
                  variant="soft"
                  tone={getKitchenTone(status)}
                  selected={statusFilter === status}
                  onPress={() => setStatusFilter(status)}
                />
              ))}
            </ScrollView>
          ) : null}
        </View>

        {viewMode === 'BATCHES' ? (
          <FlashList
            data={sortedBatches}
            numColumns={numColumns}
            key={`batches-${numColumns}`}
            keyExtractor={item => `${item.menuItemId}-${item.kitchenStatus}`}
            renderItem={renderBatchItem}
            extraData={updatingBatchKey}
            getItemType={getBatchItemType}
            maintainVisibleContentPosition={FLASHLIST_STABLE_CONFIG}
            drawDistance={600}
            scrollEventThrottle={8}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={handleRefresh}
                tintColor={theme.primary}
              />
            }
            ListEmptyComponent={emptyComponent}
          />
        ) : viewMode === 'QUEUE' ? (
          <FlashList
            data={sortedQueueItems}
            numColumns={numColumns}
            key={`queue-${numColumns}`}
            keyExtractor={item => String(item.id)}
            renderItem={renderQueueItem}
            extraData={updatingItemId}
            getItemType={getQueueItemType}
            maintainVisibleContentPosition={FLASHLIST_STABLE_CONFIG}
            drawDistance={600}
            scrollEventThrottle={8}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={handleRefresh}
                tintColor={theme.primary}
              />
            }
            ListEmptyComponent={emptyComponent}
          />
        ) : (
          <FlashList
            data={sortedOrders}
            numColumns={numColumns}
            key={`orders-${numColumns}`}
            extraData={ordersExtraData}
            keyExtractor={item => String(item.id)}
            renderItem={renderOrderItem}
            getItemType={getOrderItemType}
            maintainVisibleContentPosition={FLASHLIST_STABLE_CONFIG}
            drawDistance={600}
            scrollEventThrottle={8}
            contentContainerStyle={styles.listContent}
            onEndReached={() => {
              if (
                !isLoading &&
                !isRefreshing &&
                !isLoadingMore &&
                !isLast &&
                !isFetchingMoreRef.current
              ) {
                fetchOpenOrders(page + 1, 'more');
              }
            }}
            onEndReachedThreshold={0.35}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={handleRefresh}
                tintColor={theme.primary}
              />
            }
            ListEmptyComponent={emptyComponent}
            ListFooterComponent={
              isLoadingMore ? (
                <View style={styles.footerLoader}>
                  <ActivityIndicator color={theme.primary} />
                </View>
              ) : null
            }
          />
        )}
      </View>
    </AppScreen>
  );
};

export default memo(KitchenScreen);
