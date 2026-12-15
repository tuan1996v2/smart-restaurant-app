import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useIsFocused } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppPress from '@/components/ui/appPress/AppPress';
import AppTag from '@/components/ui/appTag/AppTag';
import AppButton from '@/components/ui/appButton/AppButton';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import { toast } from '@/components/ui/alert/useAlertStore';
import { useStyles } from '@/theme/useStyles';
import { useResponsive } from '@/theme/Responsive';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useAuthStore } from '@/store/useAuthStore';
import { formatDate } from '@/utils/formatters';
import { normalizeApiError } from '@/api/apiClient';
import type {
  KitchenBatchResponse,
  KitchenItemStatus,
  KitchenQueueItemResponse,
  OrderItemResponse,
  OrderResponse,
} from '@/api/types';
import { kitchenApi } from '../api/kitchenApi';
import { createKitchenStyles } from './KitchenScreen.styles';

type KitchenViewMode = 'BATCHES' | 'QUEUE' | 'ORDERS';

const PAGE_SIZE = 20;
const FLASHLIST_STABLE_CONFIG = { disabled: true } as const;

const KITCHEN_STATUS_ORDER: Record<KitchenItemStatus, number> = {
  PENDING: 0,
  COOKING: 1,
  READY: 2,
  SERVED: 3,
};

const NEXT_STATUS: Record<KitchenItemStatus, KitchenItemStatus | null> = {
  PENDING: 'COOKING',
  COOKING: 'READY',
  READY: 'SERVED',
  SERVED: null,
};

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

const KitchenScreen: React.FC = () => {
  const { t } = useTranslation();
  const isFocused = useIsFocused();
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

  // Batch & Time Queue data
  const [batches, setBatches] = useState<KitchenBatchResponse[]>([]);
  const [queueItems, setQueueItems] = useState<KitchenQueueItemResponse[]>([]);
  const [updatingBatchKey, setUpdatingBatchKey] = useState<string | null>(null);
  const [updatingItemId, setUpdatingItemId] = useState<number | null>(null);

  // Per-order view data
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [detailsMap, setDetailsMap] = useState<Record<number, OrderResponse>>({});
  const [expandedOrderIds, setExpandedOrderIds] = useState<Record<number, boolean>>({});
  const [loadingDetailId, setLoadingDetailId] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [isLast, setIsLast] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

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

  const canActOnNextStatus = useCallback(
    (nextStatus: KitchenItemStatus | null): boolean => {
      if (!nextStatus) return false;
      if (nextStatus === 'SERVED') return canServeDish;
      return canKitchenCook;
    },
    [canKitchenCook, canServeDish],
  );

  const getStatusPriorityTier = useCallback(
    (status?: KitchenItemStatus): number => {
      const normalized = status ?? 'PENDING';
      if (canActOnNextStatus(NEXT_STATUS[normalized])) return 0;
      if (normalized === 'SERVED') return 2;
      return 1;
    },
    [canActOnNextStatus],
  );

  const formatWaitLabel = useCallback(
    (minutes: number) =>
      minutes <= 0 ? t('kitchen.wait_just_now') : t('kitchen.wait_minutes', { minutes }),
    [t],
  );

  const fetchBatchesAndQueue = useCallback(
    async (fetchMode: 'initial' | 'refresh' | 'silent' = 'initial') => {
      if (fetchMode === 'refresh') {
        setIsRefreshing(true);
      } else if (fetchMode === 'initial') {
        setIsLoading(true);
      }
      try {
        if (viewMode === 'BATCHES') {
          const data = await kitchenApi.getBatches(statusFilter);
          setBatches(data);
        } else if (viewMode === 'QUEUE') {
          const data = await kitchenApi.getQueue(statusFilter);
          setQueueItems(data);
        }
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [statusFilter, viewMode],
  );

  const fetchOpenOrders = useCallback(
    async (nextPage: number, modeType: 'initial' | 'refresh' | 'more') => {
      if (modeType === 'initial') setIsLoading(true);
      if (modeType === 'refresh') setIsRefreshing(true);
      if (modeType === 'more') setIsLoadingMore(true);

      try {
        const result = await kitchenApi.getOpenOrders(nextPage, PAGE_SIZE);
        setOrders(prev => (nextPage === 0 ? result.content : [...prev, ...result.content]));
        setPage(result.page);
        setIsLast(result.last);

        if (result.content.length > 0) {
          const detailResults = await Promise.allSettled(
            result.content.map(entry => kitchenApi.getOrderDetail(entry.id)),
          );
          const loadedDetails: Record<number, OrderResponse> = {};
          for (const settled of detailResults) {
            if (settled.status === 'fulfilled') {
              loadedDetails[settled.value.id] = settled.value;
            }
          }

          if (Object.keys(loadedDetails).length > 0) {
            setDetailsMap(prev => ({ ...prev, ...loadedDetails }));
            if (nextPage === 0) {
              const firstActionable =
                result.content.find(entry => {
                  const detail = loadedDetails[entry.id];
                  return detail?.items.some(i =>
                    canActOnNextStatus(NEXT_STATUS[i.kitchenStatus ?? 'PENDING']),
                  );
                }) ?? result.content[0];
              setExpandedOrderIds(prev => ({ ...prev, [firstActionable.id]: true }));
            }
          }
        }
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
        setIsLoadingMore(false);
      }
    },
    [canActOnNextStatus],
  );

  useEffect(() => {
    if (!isFocused) return;
    if (viewMode === 'ORDERS') {
      fetchOpenOrders(0, 'initial');
    } else {
      fetchBatchesAndQueue('initial');
    }
  }, [fetchBatchesAndQueue, fetchOpenOrders, isFocused, viewMode]);

  const handleRefresh = useCallback(() => {
    if (viewMode === 'ORDERS') {
      setDetailsMap({});
      fetchOpenOrders(0, 'refresh');
    } else {
      fetchBatchesAndQueue('refresh');
    }
  }, [fetchBatchesAndQueue, fetchOpenOrders, viewMode]);

  const sortedBatches = useMemo(
    () =>
      [...batches].sort((a, b) => {
        const tierDiff =
          getStatusPriorityTier(a.kitchenStatus) - getStatusPriorityTier(b.kitchenStatus);
        if (tierDiff !== 0) return tierDiff;
        const statusDiff =
          KITCHEN_STATUS_ORDER[a.kitchenStatus] - KITCHEN_STATUS_ORDER[b.kitchenStatus];
        if (statusDiff !== 0) return statusDiff;
        if (b.maxWaitMinutes !== a.maxWaitMinutes) {
          return b.maxWaitMinutes - a.maxWaitMinutes;
        }
        return a.menuItemId - b.menuItemId;
      }),
    [batches, getStatusPriorityTier],
  );

  const sortedQueueItems = useMemo(
    () =>
      [...queueItems].sort((a, b) => {
        const tierDiff =
          getStatusPriorityTier(a.kitchenStatus) - getStatusPriorityTier(b.kitchenStatus);
        if (tierDiff !== 0) return tierDiff;
        const statusDiff =
          KITCHEN_STATUS_ORDER[a.kitchenStatus] - KITCHEN_STATUS_ORDER[b.kitchenStatus];
        if (statusDiff !== 0) return statusDiff;
        if (b.waitMinutes !== a.waitMinutes) {
          return b.waitMinutes - a.waitMinutes;
        }
        return a.id - b.id;
      }),
    [getStatusPriorityTier, queueItems],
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
        if (getStatusPriorityTier(status) === 0) actionable += 1;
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
  }, [detailsMap, getStatusPriorityTier, orders]);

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

  const handleToggleExpand = useCallback(
    async (orderId: number) => {
      const willExpand = !expandedOrderIds[orderId];
      setExpandedOrderIds(prev => ({ ...prev, [orderId]: willExpand }));

      if (willExpand && !detailsMap[orderId]) {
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
    },
    [detailsMap, expandedOrderIds],
  );

  const renderBatchItem = useCallback(
    ({ item }: { item: KitchenBatchResponse }) => {
      const nextStatus = NEXT_STATUS[item.kitchenStatus];
      const canBatchAct = canActOnNextStatus(nextStatus);
      const batchKey = `${item.menuItemId}:${item.kitchenStatus}`;
      const isUrgent = item.maxWaitMinutes >= 15;

      return (
        <View style={styles.cardWrapper}>
          <View
            style={[
              styles.orderCard,
              isUrgent && canBatchAct && styles.urgentCard,
              !canBatchAct && styles.cardDone,
            ]}>
            <View style={styles.batchHeader}>
              <View style={styles.qtyHeroBadge}>
                <AppText variant="h2" weight="bold" color="inverted">
                  x{item.totalQuantity}
                </AppText>
              </View>
              <View style={styles.orderTitleWrap}>
                <AppText variant={isTablet ? 'h2' : 'h3'} weight="bold" numberOfLines={2}>
                  {item.itemName}
                </AppText>
                <AppText variant="caption" color="secondary">
                  {t('kitchen.orders_count_meta', { count: item.orderCount })} •{' '}
                  {formatWaitLabel(item.maxWaitMinutes)}
                </AppText>
              </View>
              <AppTag
                label={item.kitchenStatusLabel || statusLabels[item.kitchenStatus]}
                tone={getKitchenTone(item.kitchenStatus)}
                variant="soft"
                size="sm"
              />
            </View>

            <View style={styles.itemsContainer}>
              {item.items.map(entry => (
                <View key={entry.id} style={styles.batchSubRow}>
                  <View style={styles.itemInfo}>
                    <AppText variant="bodySm" weight="bold">
                      {entry.tableName ||
                        (entry.tableId
                          ? t('kitchen.table_fallback', { id: entry.tableId })
                          : '-')}{' '}
                      • x{entry.quantity}
                    </AppText>
                    <AppText variant="caption" color="secondary">
                      {formatWaitLabel(entry.waitMinutes)}
                      {entry.orderedAt
                        ? ` (${formatDate(entry.orderedAt, 'DD/MM/YYYY HH:mm')})`
                        : ''}
                      {entry.note ? ` • ${entry.note}` : ''}
                    </AppText>
                  </View>
                  {canBatchAct && nextStatus && item.items.length > 1 ? (
                    <AppTag
                      label={actionLabels[nextStatus as Exclude<KitchenItemStatus, 'PENDING'>]}
                      tone={nextStatus === 'SERVED' ? 'success' : 'primary'}
                      variant="outline"
                      size="sm"
                      onPress={() => handleSingleItemTransition(entry.id, entry.kitchenStatus)}
                    />
                  ) : null}
                </View>
              ))}
            </View>

            {canBatchAct && nextStatus ? (
              <AppButton
                title={t('kitchen.batch_action_label', {
                  action: actionLabels[nextStatus as Exclude<KitchenItemStatus, 'PENDING'>],
                  count: item.totalQuantity,
                })}
                size={isTablet ? 'lg' : 'md'}
                color={
                  nextStatus === 'SERVED'
                    ? theme.success
                    : nextStatus === 'READY'
                    ? theme.info
                    : theme.primary
                }
                loading={updatingBatchKey === batchKey}
                disabled={updatingBatchKey === batchKey}
                onPress={() => handleBatchTransition(item)}
              />
            ) : null}
          </View>
        </View>
      );
    },
    [
      actionLabels,
      canActOnNextStatus,
      formatWaitLabel,
      handleBatchTransition,
      handleSingleItemTransition,
      isTablet,
      statusLabels,
      styles,
      t,
      theme.info,
      theme.primary,
      theme.success,
      updatingBatchKey,
    ],
  );

  const renderQueueItem = useCallback(
    ({ item }: { item: KitchenQueueItemResponse }) => {
      const nextStatus = NEXT_STATUS[item.kitchenStatus];
      const canAct = canActOnNextStatus(nextStatus);
      const isUrgent = item.waitMinutes >= 15;

      return (
        <View style={styles.cardWrapper}>
          <View
            style={[
              styles.orderCard,
              isUrgent && canAct && styles.urgentCard,
              !canAct && styles.cardDone,
            ]}>
            <View style={styles.orderHeader}>
              <View style={styles.orderTitleWrap}>
                <AppText variant={isTablet ? 'h2' : 'h3'} weight="bold">
                  {item.itemName} x{item.quantity}
                </AppText>
                <AppText variant="bodySm" color="secondary">
                  {item.tableName ||
                    (item.tableId ? t('kitchen.table_fallback', { id: item.tableId }) : '-')}{' '}
                  • {item.orderCode}
                </AppText>
              </View>
              <AppTag
                label={formatWaitLabel(item.waitMinutes)}
                tone={isUrgent ? 'error' : item.waitMinutes >= 8 ? 'warning' : 'neutral'}
                variant="soft"
                size="sm"
              />
            </View>

            <View style={styles.queueMetaRow}>
              <AppTag
                label={item.kitchenStatusLabel || statusLabels[item.kitchenStatus]}
                tone={getKitchenTone(item.kitchenStatus)}
                variant="soft"
                size="sm"
              />
              {item.orderedAt ? (
                <AppText variant="caption" color="secondary">
                  {formatDate(item.orderedAt, 'DD/MM/YYYY HH:mm')}
                </AppText>
              ) : null}
            </View>

            {item.note ? (
              <AppText variant="bodySm" color="warning" weight="semibold">
                {t('guest.note_prefix', { note: item.note })}
              </AppText>
            ) : null}

            {canAct && nextStatus ? (
              <AppButton
                title={actionLabels[nextStatus as Exclude<KitchenItemStatus, 'PENDING'>]}
                size={isTablet ? 'md' : 'sm'}
                color={
                  nextStatus === 'SERVED'
                    ? theme.success
                    : nextStatus === 'READY'
                    ? theme.info
                    : theme.primary
                }
                loading={updatingItemId === item.id}
                disabled={updatingItemId === item.id}
                onPress={() => handleSingleItemTransition(item.id, item.kitchenStatus)}
              />
            ) : null}
          </View>
        </View>
      );
    },
    [
      actionLabels,
      canActOnNextStatus,
      formatWaitLabel,
      handleSingleItemTransition,
      isTablet,
      statusLabels,
      styles,
      t,
      theme.info,
      theme.primary,
      theme.success,
      updatingItemId,
    ],
  );

  const renderOrderItem = useCallback(
    ({ item }: { item: OrderResponse }) => {
      const detail = detailsMap[item.id];
      const displayOrder = detail ?? item;
      const rawItems: OrderItemResponse[] = displayOrder.items ?? [];
      const sortedItems = [...rawItems].sort((a, b) => {
        const tierDiff =
          getStatusPriorityTier(a.kitchenStatus) - getStatusPriorityTier(b.kitchenStatus);
        if (tierDiff !== 0) return tierDiff;
        const statusDiff =
          KITCHEN_STATUS_ORDER[a.kitchenStatus ?? 'PENDING'] -
          KITCHEN_STATUS_ORDER[b.kitchenStatus ?? 'PENDING'];
        if (statusDiff !== 0) return statusDiff;
        return a.id - b.id;
      });
      const actionableCount = sortedItems.filter(
        entry => getStatusPriorityTier(entry.kitchenStatus) === 0,
      ).length;
      const unservedCount = sortedItems.filter(entry => entry.kitchenStatus !== 'SERVED').length;
      const isOrderDoneForUser = Boolean(detail) && actionableCount === 0;
      const isExpanded = Boolean(expandedOrderIds[item.id]);

      return (
        <View style={styles.cardWrapper}>
          <View style={[styles.orderCard, isOrderDoneForUser && styles.cardDone]}>
            <AppPress
              disableAnimation
              onPress={() => handleToggleExpand(item.id)}
              style={styles.orderHeader}>
              <View style={styles.orderTitleWrap}>
                <AppText variant="h3">{item.orderCode}</AppText>
                <AppText variant="caption" color="secondary">
                  {displayOrder.tableName || t('kitchen.table_fallback', { id: item.tableId })}
                  {item.createdAt ? ` • ${formatDate(item.createdAt, 'DD/MM/YYYY HH:mm')}` : ''}
                </AppText>
              </View>
              <View style={styles.orderHeaderBadges}>
                {detail && rawItems.length > 0 ? (
                  actionableCount > 0 ? (
                    <AppTag
                      label={t('kitchen.actionable_count', { count: actionableCount })}
                      tone="warning"
                      variant="soft"
                      size="sm"
                    />
                  ) : unservedCount === 0 ? (
                    <AppTag
                      label={t('kitchen.all_served_badge')}
                      tone="success"
                      variant="soft"
                      size="sm"
                    />
                  ) : (
                    <AppTag
                      label={t('kitchen.no_action_needed_badge')}
                      tone="neutral"
                      variant="soft"
                      size="sm"
                    />
                  )
                ) : null}
                <AppTag
                  label={isExpanded ? t('kitchen.collapse') : t('kitchen.view_items')}
                  tone="primary"
                  variant="soft"
                  size="sm"
                />
              </View>
            </AppPress>

            {isExpanded ? (
              <View style={styles.itemsContainer}>
                {loadingDetailId === item.id ? (
                  <ActivityIndicator />
                ) : sortedItems.length === 0 ? (
                  <AppText variant="bodySm" color="secondary">
                    {t('kitchen.no_items')}
                  </AppText>
                ) : (
                  sortedItems.map(entry => {
                    const currentStatus = entry.kitchenStatus ?? 'PENDING';
                    const nextStatus = NEXT_STATUS[currentStatus];
                    const canAct = canActOnNextStatus(nextStatus);
                    const isServed = currentStatus === 'SERVED';
                    return (
                      <View
                        key={entry.id}
                        style={[styles.itemRow, (isServed || !canAct) && styles.itemRowDone]}>
                        <View style={styles.itemTop}>
                          <View style={styles.itemInfo}>
                            <AppText variant="body" weight="semibold">
                              {entry.itemName} x{entry.quantity}
                            </AppText>
                            {entry.note ? (
                              <AppText variant="caption" color="secondary">
                                {t('guest.note_prefix', { note: entry.note })}
                              </AppText>
                            ) : null}
                          </View>
                          <AppTag
                            label={entry.kitchenStatusLabel ?? statusLabels[currentStatus]}
                            tone={getKitchenTone(currentStatus)}
                            variant="soft"
                            size="sm"
                          />
                        </View>
                        {canAct && nextStatus ? (
                          <AppButton
                            title={
                              actionLabels[nextStatus as Exclude<KitchenItemStatus, 'PENDING'>]
                            }
                            size="sm"
                            color={
                              nextStatus === 'SERVED'
                                ? theme.success
                                : nextStatus === 'READY'
                                ? theme.info
                                : theme.primary
                            }
                            loading={updatingItemId === entry.id}
                            disabled={updatingItemId === entry.id}
                            onPress={() =>
                              handleSingleItemTransition(entry.id, currentStatus, item.id)
                            }
                          />
                        ) : null}
                      </View>
                    );
                  })
                )}
              </View>
            ) : null}
          </View>
        </View>
      );
    },
    [
      actionLabels,
      canActOnNextStatus,
      detailsMap,
      expandedOrderIds,
      getStatusPriorityTier,
      handleSingleItemTransition,
      handleToggleExpand,
      loadingDetailId,
      statusLabels,
      styles,
      t,
      theme.info,
      theme.primary,
      theme.success,
      updatingItemId,
    ],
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
            keyExtractor={item => String(item.id)}
            renderItem={renderOrderItem}
            maintainVisibleContentPosition={FLASHLIST_STABLE_CONFIG}
            drawDistance={600}
            scrollEventThrottle={8}
            contentContainerStyle={styles.listContent}
            onEndReached={() => {
              if (!isLoading && !isRefreshing && !isLoadingMore && !isLast) {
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
