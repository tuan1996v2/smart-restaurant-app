import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import type { StaticScreenProps } from '@react-navigation/native';
import { useIsFocused } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppPress from '@/components/ui/appPress/AppPress';
import AppText from '@/components/ui/appText/AppText';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import AppInputSearch from '@/components/ui/appTextInput/AppInputSearch';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import { toast } from '@/components/ui/alert/useAlertStore';
import { GlobalLoading } from '@/store/useLoadingStore';
import { useStyles } from '@/theme/useStyles';
import { useResponsive } from '@/theme/Responsive';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { normalizeApiError } from '@/api/apiClient';
import type { KitchenItemStatus, OrderItemResponse, OrderResponse } from '@/api/types';
import NavigationService from '@/navigation/NavigationService';
import { guestApi } from '../api/guestApi';
import { useGuestOrderStore } from '../store/useGuestOrderStore';
import DishThumbnail from '../components/DishThumbnail';
import { createOrderDetailStyles } from './OrderDetailScreen.styles';

type Props = StaticScreenProps<{
  orderId: number;
  staffMode?: boolean;
}>;

type OrderItemFilter = 'ALL' | 'UNSERVED' | 'SERVED';

const FLASHLIST_STABLE_CONFIG = { disabled: true } as const;

const KITCHEN_PROGRESS_PRIORITY: Record<KitchenItemStatus, number> = {
  PENDING: 0,
  COOKING: 1,
  READY: 2,
  SERVED: 3,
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

interface OrderDetailItemCardProps {
  item: OrderItemResponse;
  index: number;
  isLandscapeGrid: boolean;
  isTablet: boolean;
  notePrefix: (note: string) => string;
  styles: ReturnType<typeof createOrderDetailStyles>;
}

const OrderDetailItemCard = memo<OrderDetailItemCardProps>(
  ({ item, index, isLandscapeGrid, isTablet, notePrefix, styles }) => {
    const status = item.kitchenStatus ?? 'PENDING';
    const wrapperStyle = isLandscapeGrid
      ? index % 2 === 0
        ? styles.itemColLeft
        : styles.itemColRight
      : styles.itemRowWrapper;

    return (
      <View style={wrapperStyle}>
        <View
          style={[
            styles.itemCard,
            isTablet && styles.itemCardTablet,
            status === 'READY' && styles.itemCardReady,
            status === 'SERVED' && styles.itemCardServed,
          ]}>
          <DishThumbnail
            imageUrl={item.imageUrl}
            fallbackLabel={item.itemName}
            compact
            style={isTablet ? [styles.itemThumb, styles.itemThumbTablet] : styles.itemThumb}
          />
          <View style={styles.itemContent}>
            <View style={styles.itemTopGroup}>
              <AppText
                variant={isTablet ? 'subtitle' : 'body'}
                weight="bold"
                numberOfLines={2}
                style={styles.itemNameText}>
                <AppText variant={isTablet ? 'subtitle' : 'body'} weight="bold" color="primary">
                  {item.quantity}x{' '}
                </AppText>
                {item.itemName}
              </AppText>
              {item.note ? (
                <AppText variant="caption" color="warning" numberOfLines={1}>
                  {notePrefix(item.note)}
                </AppText>
              ) : null}
            </View>

            <View style={styles.itemBottomRow}>
              <View style={styles.itemPriceRow}>
                <AppText
                  variant={isTablet ? 'subtitle' : 'body'}
                  weight="bold"
                  color="primary"
                  numberOfLines={1}>
                  {formatCurrency(item.lineTotal)}
                </AppText>
                {item.quantity > 1 ? (
                  <AppText variant="caption" color="secondary" numberOfLines={1}>
                    ({formatCurrency(item.unitPrice)})
                  </AppText>
                ) : null}
              </View>
              {item.kitchenStatusLabel ? (
                <View style={styles.itemStatusWrap}>
                  <AppTag
                    label={item.kitchenStatusLabel}
                    tone={getKitchenTone(status)}
                    variant="soft"
                    size="sm"
                  />
                </View>
              ) : null}
            </View>
          </View>
        </View>
      </View>
    );
  },
);

const OrderDetailScreen: React.FC<Props> = ({ route }) => {
  const { orderId, staffMode = false } = route.params;
  const { t } = useTranslation();
  const isFocused = useIsFocused();
  const styles = useStyles(createOrderDetailStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const { width, isTablet, isTabletLandscape } = useResponsive();
  const numColumns = isTabletLandscape && width >= 940 ? 2 : 1;

  const boundTable = useGuestOrderStore(state => state.boundTable);
  const boundTableId = boundTable?.id;
  const clearActiveOrder = useGuestOrderStore(state => state.clearActiveOrder);
  const clearStaffOrder = useGuestOrderStore(state => state.clearStaffOrder);

  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [itemFilter, setItemFilter] = useState<OrderItemFilter>('ALL');
  const [itemKeyword, setItemKeyword] = useState('');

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

  const summaryCardNode = order ? (
    <View style={isTabletLandscape ? styles.summaryEmbedded : styles.summaryCard}>
      <View style={styles.summaryMetaBlock}>
        <View style={styles.rowBetween}>
          <AppText variant={isTablet ? 'subtitle' : 'body'} weight="bold" numberOfLines={1}>
            {order.orderCode}
          </AppText>
          {order.status !== 'OPEN' ? (
            <AppTag label={order.statusLabel} tone={statusTone} variant="soft" size="sm" />
          ) : null}
        </View>
        {order.createdAt ? (
          <AppText variant="caption" color="secondary">
            {formatDate(order.createdAt, 'DD/MM/YYYY HH:mm')}
          </AppText>
        ) : null}
      </View>

      {order.paymentRequested && order.status === 'OPEN' ? (
        <View style={styles.paymentRequestedBanner}>
          <AppText variant="caption" weight="bold" color="warning">
            {t('guest.payment_requested_banner_title')}
          </AppText>
          <AppText variant="caption" color="secondary">
            {t('guest.payment_requested_banner_desc')}
          </AppText>
        </View>
      ) : null}

      <View style={styles.summaryTotalBox}>
        <AppText variant="bodySm" weight="semibold" color="secondary">
          {t('guest.total_amount')}
        </AppText>
        <AppText variant={isTablet ? 'h2' : 'h3'} weight="bold" color="primary" numberOfLines={1}>
          {formatCurrency(order.totalAmount)}
        </AppText>
      </View>
    </View>
  ) : null;

  const isSegmentedExpanded = !(isTabletLandscape && Boolean(order && order.items.length >= 6));

  const filterChipsRow = order ? (
    <View style={styles.filterSegmentedBar}>
      {(
        [
          {
            key: 'ALL',
            label: t('table_detail.items_filter_all', { count: itemProgress.totalEntries }),
            activeColor: 'primary',
          },
          {
            key: 'UNSERVED',
            label: t('table_detail.items_filter_unserved', { count: itemProgress.unservedCount }),
            activeColor: 'warning',
          },
          {
            key: 'SERVED',
            label: t('table_detail.items_filter_served', { count: itemProgress.servedCount }),
            activeColor: 'success',
          },
        ] as const
      ).map(tab => {
        const selected = itemFilter === tab.key;
        return (
          <AppPress
            key={tab.key}
            onPress={() => setItemFilter(tab.key)}
            style={[
              styles.filterSegmentBtn,
              isSegmentedExpanded && styles.filterSegmentBtnFlex,
              selected && styles.filterSegmentBtnActive,
            ]}>
            <AppText
              variant="caption"
              weight={selected ? 'bold' : 'semibold'}
              color={selected ? tab.activeColor : 'secondary'}
              numberOfLines={1}>
              {tab.label}
            </AppText>
          </AppPress>
        );
      })}
    </View>
  ) : null;

  const itemsHeaderControls = order ? (
    <View style={styles.itemsHeaderCard}>
      <View style={styles.rowBetween}>
        <AppText variant={isTablet ? 'h3' : 'subtitle'} weight="bold">
          {t('guest.ordered_items_title', { count: order.items.length })}
        </AppText>
        <AppTag
          label={t('table_detail.served_summary', {
            served: itemProgress.served,
            total: itemProgress.total,
          })}
          tone={itemProgress.served === itemProgress.total ? 'success' : 'warning'}
          variant="soft"
          size="sm"
        />
      </View>

      {isTabletLandscape && order.items.length >= 6 ? (
        <View style={styles.itemsFilterRowLandscape}>
          <View style={styles.itemsSearchLandscapeWrap}>
            <AppInputSearch
              value={itemKeyword}
              onChangeText={setItemKeyword}
              placeholder={t('table_detail.search_ordered_placeholder')}
            />
          </View>
          <View style={styles.itemsFilterChipsWrap}>{filterChipsRow}</View>
        </View>
      ) : (
        <>
          {order.items.length >= 6 ? (
            <AppInputSearch
              value={itemKeyword}
              onChangeText={setItemKeyword}
              placeholder={t('table_detail.search_ordered_placeholder')}
            />
          ) : null}
          {order.items.length > 0 ? filterChipsRow : null}
        </>
      )}
    </View>
  ) : null;

  const renderItem = useCallback(
    ({ item, index }: { item: OrderItemResponse; index: number }) => (
      <OrderDetailItemCard
        item={item}
        index={index}
        isLandscapeGrid={numColumns > 1}
        isTablet={isTablet}
        notePrefix={formatNoteLabel}
        styles={styles}
      />
    ),
    [formatNoteLabel, isTablet, numColumns, styles],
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
            onAction={() => loadOrder(false)}
          />
        ) : isTabletLandscape ? (
          <View style={styles.landscapeShell}>
            <View style={styles.landscapeLeft}>
              {itemsHeaderControls}
              <FlashList
                data={filteredSortedItems}
                numColumns={numColumns}
                key={`od-land-${numColumns}`}
                keyExtractor={keyExtractor}
                renderItem={renderItem}
                maintainVisibleContentPosition={FLASHLIST_STABLE_CONFIG}
                drawDistance={600}
                scrollEventThrottle={8}
                contentContainerStyle={styles.landscapeListContent}
                refreshControl={
                  <RefreshControl
                    refreshing={isRefreshing}
                    onRefresh={() => loadOrder(true)}
                    tintColor={theme.primary}
                  />
                }
                ListEmptyComponent={emptyItemsNode}
              />
            </View>

            <View style={styles.landscapeRightPanel}>
              {summaryCardNode}
              <View style={styles.landscapeActions}>
                {order.status === 'OPEN' ? (
                  <AppButton
                    title={t('guest.add_more_items')}
                    size="md"
                    onPress={handleOrderMore}
                  />
                ) : null}
                {order.status === 'OPEN' && !order.paymentRequested ? (
                  <AppButton
                    title={t('guest.request_payment_cta')}
                    size="md"
                    color={theme.warning}
                    onPress={handleRequestPayment}
                  />
                ) : null}
                <AppPress onPress={handleBackHome} style={styles.minimalHomeBtn}>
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
              maintainVisibleContentPosition={FLASHLIST_STABLE_CONFIG}
              drawDistance={600}
              scrollEventThrottle={8}
              contentContainerStyle={styles.scrollContent}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={() => loadOrder(true)}
                  tintColor={theme.primary}
                />
              }
              ListHeaderComponent={
                <View style={styles.phoneListHeader}>
                  {summaryCardNode}
                  {itemsHeaderControls}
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
                {order.status === 'OPEN' && !order.paymentRequested ? (
                  <AppButton
                    title={t('guest.request_payment_cta')}
                    size={isTablet ? 'lg' : 'md'}
                    color={theme.warning}
                    onPress={handleRequestPayment}
                    style={styles.footerBtn}
                  />
                ) : null}
                <AppPress onPress={handleBackHome} style={styles.footerHomeBtn}>
                  <AppText variant="bodySm" weight="semibold" color="secondary">
                    {t('guest.back_home')}
                  </AppText>
                </AppPress>
              </View>
            </View>
          </>
        )}
      </View>
    </AppScreen>
  );
};

export default memo(OrderDetailScreen);
