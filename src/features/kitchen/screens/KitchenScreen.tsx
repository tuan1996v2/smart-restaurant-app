import React, { memo, useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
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
import type { KitchenItemStatus, OrderItemResponse, OrderResponse } from '@/api/types';
import { kitchenApi } from '../api/kitchenApi';
import { createKitchenStyles } from './KitchenScreen.styles';

const PAGE_SIZE = 20;

const STATUS_LABEL: Record<KitchenItemStatus, string> = {
  PENDING: 'Chờ nấu',
  COOKING: 'Đang nấu',
  READY: 'Chờ bưng',
  SERVED: 'Đã phục vụ',
};

const NEXT_STATUS: Record<KitchenItemStatus, KitchenItemStatus | null> = {
  PENDING: 'COOKING',
  COOKING: 'READY',
  READY: 'SERVED',
  SERVED: null,
};

const STATUS_ACTIONS: { status: KitchenItemStatus; label: string }[] = [
  { status: 'COOKING', label: 'Bắt đầu nấu' },
  { status: 'READY', label: 'Nấu xong' },
  { status: 'SERVED', label: 'Đã bưng' },
];

const parseServerStatusFromError = (message: string): KitchenItemStatus | null => {
  const match = message.match(/từ\s+(PENDING|COOKING|READY|SERVED)\s+sang/i);
  if (!match) return null;
  return match[1].toUpperCase() as KitchenItemStatus;
};

interface OrderCardProps {
  order: OrderResponse;
  detail?: OrderResponse;
  isExpanded: boolean;
  isLoadingDetail: boolean;
  itemStatusMap: Record<number, KitchenItemStatus>;
  updatingItemId: number | null;
  canKitchenCook: boolean;
  canServeDish: boolean;
  onToggleExpand: (orderId: number) => void;
  onUpdateItemStatus: (orderId: number, item: OrderItemResponse, next: KitchenItemStatus) => void;
  styles: ReturnType<typeof createKitchenStyles>;
}

const KitchenOrderCard = memo<OrderCardProps>(
  ({
    order,
    detail,
    isExpanded,
    isLoadingDetail,
    itemStatusMap,
    updatingItemId,
    canKitchenCook,
    canServeDish,
    onToggleExpand,
    onUpdateItemStatus,
    styles,
  }) => {
    const { t } = useTranslation();
    const displayOrder = detail ?? order;
    const items = displayOrder.items ?? [];

    return (
      <View style={styles.cardWrapper}>
        <View style={styles.orderCard}>
          <AppPress
            disableAnimation
            onPress={() => onToggleExpand(order.id)}
            style={styles.orderHeader}>
            <View style={styles.orderTitleWrap}>
              <AppText variant="h3">{order.orderCode}</AppText>
              <AppText variant="caption" color="secondary">
                {displayOrder.tableName || t('kitchen.table_fallback', { id: order.tableId })}
                {order.createdAt ? ` • ${formatDate(order.createdAt, 'DD/MM/YYYY HH:mm')}` : ''}
              </AppText>
            </View>
            <AppTag
              label={isExpanded ? t('kitchen.collapse') : t('kitchen.view_items')}
              tone="primary"
              variant="soft"
              size="sm"
            />
          </AppPress>

          {isExpanded ? (
            <View style={styles.itemsContainer}>
              {isLoadingDetail ? (
                <ActivityIndicator />
              ) : items.length === 0 ? (
                <AppText variant="bodySm" color="secondary">
                  {t('kitchen.no_items')}
                </AppText>
              ) : (
                items.map(item => {
                  const currentStatus = itemStatusMap[item.id] ?? item.kitchenStatus ?? 'PENDING';
                  const nextStatus = NEXT_STATUS[currentStatus];
                  const tone =
                    currentStatus === 'SERVED'
                      ? 'success'
                      : currentStatus === 'READY'
                      ? 'primary'
                      : currentStatus === 'COOKING'
                      ? 'warning'
                      : 'neutral';

                  return (
                    <View key={item.id} style={styles.itemRow}>
                      <View style={styles.itemTop}>
                        <View style={styles.itemInfo}>
                          <AppText variant="body" weight="semibold">
                            {item.itemName} x{item.quantity}
                          </AppText>
                          {item.note ? (
                            <AppText variant="caption" color="secondary">
                              {t('guest.note_prefix', { note: item.note })}
                            </AppText>
                          ) : null}
                        </View>
                        <AppTag
                          label={item.kitchenStatusLabel ?? STATUS_LABEL[currentStatus]}
                          tone={tone}
                          variant="soft"
                          size="sm"
                        />
                      </View>

                      {currentStatus !== 'SERVED' ? (
                        <View style={styles.actionRow}>
                          {STATUS_ACTIONS.filter(action => {
                            if (action.status !== nextStatus) return false;
                            if (action.status === 'SERVED') return canServeDish;
                            return canKitchenCook;
                          }).map(action => (
                            <AppButton
                              key={action.status}
                              title={action.label}
                              size="sm"
                              loading={updatingItemId === item.id && nextStatus === action.status}
                              disabled={updatingItemId === item.id}
                              onPress={() => onUpdateItemStatus(order.id, item, action.status)}
                            />
                          ))}
                        </View>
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
);

const KitchenScreen: React.FC = () => {
  const { t } = useTranslation();
  const styles = useStyles(createKitchenStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const { width } = useResponsive();
  const numColumns = width >= 720 ? 2 : 1;
  const userRole = useAuthStore(state => state.user?.role);
  const canKitchenCook = userRole === 'CHEF' || userRole === 'MANAGER' || userRole === 'ADMIN';
  const canServeDish =
    userRole === 'WAITER' ||
    userRole === 'CASHIER' ||
    userRole === 'MANAGER' ||
    userRole === 'ADMIN';

  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [detailsMap, setDetailsMap] = useState<Record<number, OrderResponse>>({});
  const [expandedOrderIds, setExpandedOrderIds] = useState<Record<number, boolean>>({});
  const [loadingDetailId, setLoadingDetailId] = useState<number | null>(null);
  const [itemStatusMap, setItemStatusMap] = useState<Record<number, KitchenItemStatus>>({});
  const [updatingItemId, setUpdatingItemId] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [isLast, setIsLast] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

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

        if (nextPage === 0 && result.content.length > 0) {
          const firstOrder = result.content[0];
          setExpandedOrderIds(prev => ({ ...prev, [firstOrder.id]: true }));
          kitchenApi
            .getOrderDetail(firstOrder.id)
            .then(detail => {
              setDetailsMap(prev => ({ ...prev, [firstOrder.id]: detail }));
            })
            .catch(() => {});
        }
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
        setIsLoadingMore(false);
      }
    },
    [],
  );

  useEffect(() => {
    fetchOpenOrders(0, 'initial');
  }, [fetchOpenOrders]);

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

  const handleUpdateItemStatus = useCallback(
    async (orderId: number, item: OrderItemResponse, nextStatus: KitchenItemStatus) => {
      setUpdatingItemId(item.id);
      try {
        const updated = await kitchenApi.updateItemStatus(item.id, nextStatus);
        setItemStatusMap(prev => ({ ...prev, [item.id]: nextStatus }));
        setDetailsMap(prev => {
          const current = prev[orderId];
          if (!current) return prev;
          return {
            ...prev,
            [orderId]: {
              ...current,
              items: current.items.map(entry =>
                entry.id === item.id ? { ...entry, ...updated, kitchenStatus: nextStatus } : entry,
              ),
            },
          };
        });
        toast.success(t('kitchen.status_updated', { status: STATUS_LABEL[nextStatus] }));
      } catch (error) {
        const apiError = normalizeApiError(error);
        const serverStatus = parseServerStatusFromError(apiError.message);
        if (serverStatus) {
          setItemStatusMap(prev => ({ ...prev, [item.id]: serverStatus }));
        }
        toast.error(apiError.message);
      } finally {
        setUpdatingItemId(null);
      }
    },
    [t],
  );

  const handleRefresh = useCallback(() => {
    setDetailsMap({});
    fetchOpenOrders(0, 'refresh');
  }, [fetchOpenOrders]);

  const handleLoadMore = useCallback(() => {
    if (isLoading || isRefreshing || isLoadingMore || isLast) return;
    fetchOpenOrders(page + 1, 'more');
  }, [fetchOpenOrders, isLast, isLoading, isLoadingMore, isRefreshing, page]);

  const renderItem = useCallback(
    ({ item }: { item: OrderResponse }) => (
      <KitchenOrderCard
        order={item}
        detail={detailsMap[item.id]}
        isExpanded={Boolean(expandedOrderIds[item.id])}
        isLoadingDetail={loadingDetailId === item.id}
        itemStatusMap={itemStatusMap}
        updatingItemId={updatingItemId}
        canKitchenCook={canKitchenCook}
        canServeDish={canServeDish}
        onToggleExpand={handleToggleExpand}
        onUpdateItemStatus={handleUpdateItemStatus}
        styles={styles}
      />
    ),
    [
      canKitchenCook,
      canServeDish,
      detailsMap,
      expandedOrderIds,
      handleToggleExpand,
      handleUpdateItemStatus,
      itemStatusMap,
      loadingDetailId,
      styles,
      updatingItemId,
    ],
  );

  const keyExtractor = useCallback((item: OrderResponse) => String(item.id), []);

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader title={t('kitchen.title')} subtitle={t('kitchen.subtitle')} />

        <FlashList
          data={orders}
          numColumns={numColumns}
          key={numColumns}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          drawDistance={600}
          scrollEventThrottle={8}
          contentContainerStyle={styles.listContent}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.35}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={theme.primary}
            />
          }
          ListEmptyComponent={
            isLoading ? (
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
            )
          }
          ListFooterComponent={
            isLoadingMore ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator color={theme.primary} />
              </View>
            ) : null
          }
        />
      </View>
    </AppScreen>
  );
};

export default memo(KitchenScreen);
