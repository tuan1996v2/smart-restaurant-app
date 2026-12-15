import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { FlashList, type ListRenderItemInfo } from '@shopify/flash-list';
import type { StaticScreenProps } from '@react-navigation/native';
import { useIsFocused } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppPress from '@/components/ui/appPress/AppPress';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import AppInputSearch from '@/components/ui/appTextInput/AppInputSearch';
import AppTextInput from '@/components/ui/appTextInput/AppTextInput';
import AppBottomSheet from '@/components/ui/bottomSheet/AppBottomSheet';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import {
  IconLock,
  IconPlus,
  IconReceipt,
  IconSettings,
  IconTablet,
  IconTransfer,
} from '@/assets/icon';
import { toast, useAlertStore } from '@/components/ui/alert/useAlertStore';
import { GlobalLoading } from '@/store/useLoadingStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useStyles } from '@/theme/useStyles';
import { s, useResponsive } from '@/theme/Responsive';
import { formatCurrency, formatDate } from '@/utils/formatters';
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
import { kitchenApi } from '@/features/kitchen/api/kitchenApi';
import { guestApi } from '../api/guestApi';
import { useGuestOrderStore } from '../store/useGuestOrderStore';
import DishThumbnail from '../components/DishThumbnail';
import { createTableDetailStyles } from './TableDetailScreen.styles';

type Props = StaticScreenProps<{
  tableId: number;
}>;

type OrderItemFilter = 'ALL' | 'UNSERVED' | 'READY' | 'SERVED';

const FLASHLIST_STABLE_CONFIG = { disabled: true } as const;

const TABLE_STATUS_OPTIONS = [
  { status: 'AVAILABLE', labelKey: 'guest.table_available' },
  { status: 'OCCUPIED', labelKey: 'guest.table_occupied' },
  { status: 'RESERVED', labelKey: 'guest.table_reserved' },
] as const;

const SEAT_FILTER_OPTIONS = [undefined, 4, 6] as const;

const STATUS_SORT_PRIORITY: Record<KitchenItemStatus, number> = {
  PENDING: 0,
  COOKING: 0,
  READY: 0,
  SERVED: 1,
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

const getTableTone = (status: TableStatus) => {
  switch (status) {
    case 'AVAILABLE':
      return 'success' as const;
    case 'OCCUPIED':
      return 'warning' as const;
    case 'LOCKED':
      return 'error' as const;
    default:
      return 'neutral' as const;
  }
};

interface OrderItemRowProps {
  item: OrderItemResponse;
  isLandscapeGrid: boolean;
  isUpdating: boolean;
  canKitchenCook: boolean;
  canServeDish: boolean;
  cookLabel: string;
  readyLabel: string;
  serveLabel: string;
  notePrefix: (note: string) => string;
  onTransition: (item: OrderItemResponse, nextStatus: KitchenItemStatus) => void;
  styles: ReturnType<typeof createTableDetailStyles>;
}

const OrderItemRow = memo<OrderItemRowProps>(
  ({
    item,
    isLandscapeGrid,
    isUpdating,
    canKitchenCook,
    canServeDish,
    cookLabel,
    readyLabel,
    serveLabel,
    notePrefix,
    onTransition,
    styles,
  }) => {
    const status = item.kitchenStatus ?? 'PENDING';
    const nextAction =
      status === 'PENDING' && canKitchenCook
        ? { status: 'COOKING' as const, label: cookLabel, tone: 'primary' as const }
        : status === 'COOKING' && canKitchenCook
        ? { status: 'READY' as const, label: readyLabel, tone: 'primary' as const }
        : status === 'READY' && canServeDish
        ? { status: 'SERVED' as const, label: serveLabel, tone: 'success' as const }
        : null;

    return (
      <View style={isLandscapeGrid ? styles.itemCardColWrapper : styles.itemRowWrapper}>
        <View
          style={[
            styles.itemCard,
            status === 'READY' && styles.itemCardReady,
            status === 'SERVED' && styles.itemCardServed,
          ]}>
          <View style={styles.itemCompactMain}>
            <DishThumbnail
              imageUrl={item.imageUrl}
              fallbackLabel={item.itemName}
              compact
              style={styles.itemThumb}
            />

            <View style={styles.titleWrap}>
              <View style={styles.itemTitleRow}>
                <View style={styles.itemQtyPill}>
                  <AppText variant="caption" weight="bold" color="primary">
                    x{item.quantity}
                  </AppText>
                </View>
                <AppText variant="body" weight="bold" numberOfLines={1} style={styles.itemNameFlex}>
                  {item.itemName}
                </AppText>
              </View>
              <AppText variant="caption" color="secondary" numberOfLines={1}>
                {formatCurrency(item.lineTotal)}
                {item.note ? ` • ${notePrefix(item.note)}` : ''}
              </AppText>
            </View>

            <AppTag
              label={item.kitchenStatusLabel || status}
              tone={getKitchenTone(status)}
              variant="soft"
              size="sm"
            />
          </View>

          {nextAction ? (
            <View style={styles.itemCompactActionBar}>
              <AppTag
                label={isUpdating ? '...' : nextAction.label}
                tone={nextAction.tone}
                variant="solid"
                size="md"
                onPress={isUpdating ? undefined : () => onTransition(item, nextAction.status)}
              />
            </View>
          ) : null}
        </View>
      </View>
    );
  },
);

const TableDetailScreen: React.FC<Props> = ({ route }) => {
  const { tableId } = route.params;
  const { t } = useTranslation();
  const isFocused = useIsFocused();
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

  // Item filtering & searching for large orders (100+ items)
  const [itemFilter, setItemFilter] = useState<OrderItemFilter>('ALL');
  const [itemKeyword, setItemKeyword] = useState('');

  // Protected Admin/Management Sheet
  const [showAdminSheet, setShowAdminSheet] = useState(false);

  // Edit Table Sheet (ADMIN / MANAGER)
  const [showEditSheet, setShowEditSheet] = useState(false);
  const [editCode, setEditCode] = useState('');
  const [editName, setEditName] = useState('');
  const [editArea, setEditArea] = useState('');
  const [editCapacity, setEditCapacity] = useState('4');

  // Transfer Table Sheet (WAITER / CASHIER / MANAGER / ADMIN)
  const [showTransferSheet, setShowTransferSheet] = useState(false);
  const [availableTables, setAvailableTables] = useState<TableResponse[]>([]);
  const [transferAreaFilter, setTransferAreaFilter] = useState<string | undefined>(undefined);
  const [transferMinCapacity, setTransferMinCapacity] = useState<number | undefined>(undefined);
  const [loadingTransferTargets, setLoadingTransferTargets] = useState(false);

  const role = user?.role;
  const isManagerOrAdmin = role === 'ADMIN' || role === 'MANAGER';
  const [showRevokeSheet, setShowRevokeSheet] = useState(false);
  const [revokeReason, setRevokeReason] = useState('');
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
        setTable(tableData);
        if (floorList.length > 0) {
          setFloors(floorList);
        }
        if (boundTableId === tableData.id) {
          syncBoundTable(tableData);
        }

        let orderIdToLoad = tableData.activeOrderId ?? null;
        if (!orderIdToLoad && tableData.status === 'OCCUPIED') {
          const openOrder = await guestApi.findOpenOrderByTable(tableId);
          orderIdToLoad = openOrder?.id ?? null;
        }

        if (orderIdToLoad) {
          const orderData = await guestApi.getOrderDetail(orderIdToLoad);
          setOrder(orderData);
        } else {
          setOrder(null);
        }
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [boundTableId, syncBoundTable, tableId],
  );

  useEffect(() => {
    if (isFocused) {
      loadDetail('initial');
    }
  }, [isFocused, loadDetail]);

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
      const option = TABLE_STATUS_OPTIONS.find(entry => entry.status === nextStatus);
      const nextStatusLabel = option ? t(option.labelKey) : table.statusLabel;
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

  const handleConfirmRevokeDevice = useCallback(async () => {
    if (!table) return;
    GlobalLoading.show(t('table_detail.revoking_device'));
    try {
      const updated = await guestApi.unbindDevice(table.id, revokeReason);
      setTable(updated);
      if (boundTableId === updated.id) {
        unbindTable();
      }
      setShowRevokeSheet(false);
      setRevokeReason('');
      toast.success(t('table_detail.revoked_device_success'));
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      GlobalLoading.hide();
    }
  }, [boundTableId, revokeReason, t, table, unbindTable]);

  const handleOpenEditSheet = useCallback(() => {
    if (!table) return;
    setShowAdminSheet(false);
    setEditCode(table.code);
    setEditName(table.name);
    setEditArea(table.area);
    setEditCapacity(String(table.capacity));
    setShowEditSheet(true);
  }, [table]);

  const handleSaveEditTable = useCallback(async () => {
    if (!table) return;
    const code = editCode.trim().toUpperCase();
    const name = editName.trim();
    const area = editArea.trim();
    const capacity = Number.parseInt(editCapacity.trim(), 10);

    if (!code || !name || !area || !Number.isFinite(capacity) || capacity < 1) {
      toast.warning(t('table_detail.table_form_invalid'));
      return;
    }

    GlobalLoading.show(t('table_detail.updating_table'));
    try {
      const updated = await guestApi.updateTable(table.id, { code, name, area, capacity });
      setTable(updated);
      if (boundTableId === updated.id) {
        syncBoundTable(updated);
      }
      setShowEditSheet(false);
      toast.success(t('table_detail.updated_table_success'));
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      GlobalLoading.hide();
    }
  }, [boundTableId, editArea, editCapacity, editCode, editName, syncBoundTable, t, table]);

  const handleDeleteTable = useCallback(() => {
    if (!table) return;
    setShowAdminSheet(false);
    useAlertStore.getState().showAlert({
      title: t('table_detail.delete_table_title'),
      content: t('table_detail.delete_table_confirm', { name: table.name }),
      buttons: [
        {
          text: t('common.cancel'),
          style: 'cancel',
        },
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

  const loadTransferTargets = useCallback(
    async (area?: string, minCap?: number) => {
      setLoadingTransferTargets(true);
      try {
        const res = await guestApi.searchTables({
          status: 'AVAILABLE',
          area,
          minCapacity: minCap,
          page: 0,
          size: 50,
        });
        setAvailableTables(res.content.filter(entry => entry.id !== tableId));
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        setLoadingTransferTargets(false);
      }
    },
    [tableId],
  );

  const handleOpenTransferSheet = useCallback(() => {
    setTransferAreaFilter(undefined);
    setTransferMinCapacity(undefined);
    setShowTransferSheet(true);
    loadTransferTargets(undefined, undefined);
  }, [loadTransferTargets]);

  const handleConfirmTransfer = useCallback(
    async (target: TableResponse) => {
      if (!table) return;
      GlobalLoading.show(t('table_detail.transferring_table'));
      try {
        const destTable = await guestApi.transferTable(table.id, target.id);
        setShowTransferSheet(false);
        toast.success(t('table_detail.transfer_success', { name: destTable.name }));
        NavigationService.replace('TableDetailScreen', { tableId: destTable.id });
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        GlobalLoading.hide();
      }
    },
    [t, table],
  );

  const isBoundHere = table ? boundTableId === table.id : false;
  const canTransferTable = Boolean(
    canOperateTable && table && (table.status === 'OCCUPIED' || order?.status === 'OPEN'),
  );
  const showRequestBillTile = Boolean(
    order?.status === 'OPEN' && canOperateTable && !order.paymentRequested,
  );
  const showCheckoutTile = Boolean(order?.status === 'OPEN' && canCheckout);

  const heroServiceCard = table ? (
    <View style={styles.card}>
      <View style={styles.heroHeaderRow}>
        <View style={styles.heroCodeBadge}>
          <AppText variant="h2" weight="bold" color="inverted" numberOfLines={1}>
            {table.code}
          </AppText>
        </View>
        <View style={styles.titleWrap}>
          <AppText variant={isTablet ? 'h2' : 'h3'} weight="bold" numberOfLines={2}>
            {table.name}
          </AppText>
          <AppText variant="bodySm" color="secondary">
            {table.area} • {t('table_detail.seats_count', { count: table.capacity })}
          </AppText>
        </View>
        <AppTag
          label={table.statusLabel}
          tone={getTableTone(table.status)}
          variant="soft"
          size={isTablet ? 'lg' : 'md'}
        />
      </View>

      {order ? (
        <View style={styles.orderTotalStrip}>
          <View>
            <AppText variant="caption" color="secondary">
              {t('table_detail.order_code_label')}
            </AppText>
            <AppText variant="body" weight="bold">
              {order.orderCode}
            </AppText>
          </View>
          <View style={styles.orderTotalRight}>
            <AppText variant="caption" color="secondary">
              {t('guest.total_amount')}
            </AppText>
            <AppText variant={isTablet ? 'h1' : 'h2'} weight="bold" color="primary">
              {formatCurrency(order.totalAmount)}
            </AppText>
          </View>
        </View>
      ) : null}

      {table.status === 'LOCKED' ? (
        <View style={styles.lockedBanner}>
          <AppText variant="bodySm" weight="bold" color="error">
            {t('table_detail.locked_banner_title')}
          </AppText>
          <AppText variant="caption" color="secondary">
            {t('table_detail.locked_banner_desc')}
          </AppText>
        </View>
      ) : null}

      {order?.paymentRequested ? (
        <View style={styles.paymentBanner}>
          <AppText variant="bodySm" weight="bold" color="warning">
            {t('table_detail.payment_requested_title')}
          </AppText>
          <AppText variant="caption" color="secondary">
            {t('table_detail.payment_requested_desc')}
          </AppText>
        </View>
      ) : null}

      {canOperateTable && table.status !== 'LOCKED' ? (
        <AppButton size="lg" onPress={handleOrderForTable}>
          <View style={styles.btnIconRow}>
            <IconPlus width={s(20)} height={s(20)} fill={theme.textInverted} />
            <AppText variant="subtitle" weight="bold" color="inverted">
              {order
                ? t('table_detail.add_items_for_table')
                : t('table_detail.create_order_for_table')}
            </AppText>
          </View>
        </AppButton>
      ) : null}

      {canTransferTable || showRequestBillTile || showCheckoutTile ? (
        <View style={styles.quickActionGrid}>
          {canTransferTable ? (
            <AppPress
              onPress={handleOpenTransferSheet}
              style={[styles.quickTile, styles.quickTileInfo]}>
              <View style={[styles.tileIconBubble, styles.tileBubbleInfo]}>
                <IconTransfer width={s(22)} height={s(22)} fill={theme.info} />
              </View>
              <AppText variant="body" weight="bold" numberOfLines={1}>
                {t('table_detail.transfer_table_cta')}
              </AppText>
            </AppPress>
          ) : null}

          {showRequestBillTile ? (
            <AppPress
              onPress={handleRequestPayment}
              style={[styles.quickTile, styles.quickTileWarning]}>
              <View style={[styles.tileIconBubble, styles.tileBubbleWarning]}>
                <IconReceipt width={s(22)} height={s(22)} fill={theme.warning} />
              </View>
              <AppText variant="body" weight="bold" numberOfLines={1}>
                {t('guest.request_payment_cta')}
              </AppText>
            </AppPress>
          ) : null}

          {showCheckoutTile ? (
            <AppPress
              onPress={() => NavigationService.navigate('CashierScreen')}
              style={[styles.quickTile, styles.quickTileSuccess]}>
              <View style={[styles.tileIconBubble, styles.tileBubbleSuccess]}>
                <IconReceipt width={s(22)} height={s(22)} fill={theme.success} />
              </View>
              <AppText variant="body" weight="bold" numberOfLines={1}>
                {t('cashier.checkout_button')}
              </AppText>
            </AppPress>
          ) : null}
        </View>
      ) : null}
    </View>
  ) : null;

  const statusSelectorCard =
    table && canOperateTable ? (
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <AppText variant="subtitle" weight="bold">
            {t('table_detail.change_status_title')}
          </AppText>
          <AppText variant="caption" color="secondary">
            {t('table_detail.status_change_hint')}
          </AppText>
        </View>
        <View style={styles.statusSegmentRow}>
          {TABLE_STATUS_OPTIONS.map(option => {
            const active = table.status === option.status;
            const dotStyle =
              option.status === 'AVAILABLE'
                ? styles.dotAvailable
                : option.status === 'OCCUPIED'
                ? styles.dotOccupied
                : styles.dotReserved;
            return (
              <AppPress
                key={option.status}
                onPress={() => handleChangeTableStatus(option.status)}
                style={[styles.statusSegmentBtn, active && styles.statusSegmentBtnActive]}>
                <View style={[styles.statusDot, dotStyle]} />
                <AppText
                  variant="bodySm"
                  weight={active ? 'bold' : 'semibold'}
                  color={active ? 'primary' : undefined}
                  numberOfLines={1}>
                  {t(option.labelKey)}
                </AppText>
              </AppPress>
            );
          })}
        </View>
      </View>
    ) : null;

  const deviceAndAdminCard =
    table && (canBindIpad || isManagerOrAdmin) ? (
      <View style={styles.card}>
        <View style={styles.deviceHeaderRow}>
          <View style={styles.tileIconBubble}>
            <IconTablet width={s(20)} height={s(20)} fill={theme.primary} />
          </View>
          <View style={styles.titleWrap}>
            <AppText variant="label" color="secondary">
              {t('table_detail.bound_device_section_title')}
            </AppText>
            {table.deviceBound ? (
              <>
                <AppText variant="body" weight="bold">
                  {table.boundDeviceName || table.boundDeviceId}
                </AppText>
                <AppText variant="caption" color="secondary">
                  {t('table_detail.bound_device_meta', {
                    by: table.boundByName || '-',
                    time: table.boundAt ? formatDate(table.boundAt, 'DD/MM/YYYY HH:mm') : '-',
                  })}
                </AppText>
              </>
            ) : (
              <AppText variant="bodySm" color="secondary">
                {t('table_detail.no_device_bound')}
              </AppText>
            )}
          </View>
        </View>

        <View style={styles.dualActionRow}>
          {canBindIpad ? (
            <AppPress onPress={handleBindThisIpad} style={[styles.subtleActionBtn, styles.flexBtn]}>
              <IconTablet width={s(18)} height={s(18)} fill={theme.primary} />
              <AppText variant="bodySm" weight="bold" color="primary" numberOfLines={1}>
                {isBoundHere ? t('table_detail.rebind_ipad_cta') : t('table_detail.bind_ipad_cta')}
              </AppText>
            </AppPress>
          ) : null}

          {isManagerOrAdmin ? (
            <AppPress
              onPress={() => setShowAdminSheet(true)}
              style={[styles.subtleActionBtn, styles.flexBtn]}>
              <IconSettings width={s(18)} height={s(18)} fill={theme.text} />
              <AppText variant="bodySm" weight="bold" numberOfLines={1}>
                {t('table_detail.admin_tools_cta')}
              </AppText>
            </AppPress>
          ) : null}
        </View>
      </View>
    ) : null;

  const orderItemsControlsHeader = order ? (
    <View style={styles.itemsHeaderSection}>
      <View style={styles.sectionHeaderRow}>
        <AppText variant={isTablet ? 'h2' : 'h3'}>
          {t('guest.ordered_items_title', { count: order.items.length })}
        </AppText>
        <View style={styles.headerBadgesGroup}>
          <AppTag
            label={t('table_detail.served_summary', {
              served: itemStats.served,
              total: itemStats.total,
            })}
            tone={itemStats.remaining === 0 ? 'success' : 'warning'}
            variant="soft"
            size="sm"
          />
          {canServeDish && itemStats.readyIds.length >= 2 ? (
            <AppTag
              label={
                isBatchServing
                  ? '...'
                  : t('table_detail.serve_all_ready_cta', { count: itemStats.readyIds.length })
              }
              tone="success"
              variant="solid"
              size="sm"
              onPress={isBatchServing ? undefined : handleServeAllReady}
            />
          ) : null}
        </View>
      </View>

      {order.items.length > 0 ? (
        <AppInputSearch
          value={itemKeyword}
          onChangeText={setItemKeyword}
          placeholder={t('table_detail.search_ordered_placeholder')}
        />
      ) : null}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.horizontalChipRow}>
        <AppTag
          label={t('table_detail.items_filter_all', { count: itemStats.totalEntries })}
          size="sm"
          variant="soft"
          tone="primary"
          selected={itemFilter === 'ALL'}
          onPress={() => setItemFilter('ALL')}
        />
        <AppTag
          label={t('table_detail.items_filter_unserved', { count: itemStats.unservedCount })}
          size="sm"
          variant="soft"
          tone="warning"
          selected={itemFilter === 'UNSERVED'}
          onPress={() => setItemFilter('UNSERVED')}
        />
        <AppTag
          label={t('table_detail.items_filter_ready', { count: itemStats.readyCount })}
          size="sm"
          variant="soft"
          tone="primary"
          selected={itemFilter === 'READY'}
          onPress={() => setItemFilter('READY')}
        />
        <AppTag
          label={t('table_detail.items_filter_served', { count: itemStats.servedCount })}
          size="sm"
          variant="soft"
          tone="success"
          selected={itemFilter === 'SERVED'}
          onPress={() => setItemFilter('SERVED')}
        />
      </ScrollView>
    </View>
  ) : null;

  const cookLabel = t('kitchen.action_cook');
  const readyLabel = t('kitchen.action_ready');
  const serveLabel = t('kitchen.action_serve');
  const formatNoteLabel = useCallback((note: string) => t('guest.note_prefix', { note }), [t]);

  const renderOrderItem = useCallback(
    ({ item, extraData }: ListRenderItemInfo<OrderItemResponse>) => (
      <OrderItemRow
        item={item}
        isLandscapeGrid={numItemColumns > 1}
        isUpdating={extraData === item.id}
        canKitchenCook={canKitchenCook}
        canServeDish={canServeDish}
        cookLabel={cookLabel}
        readyLabel={readyLabel}
        serveLabel={serveLabel}
        notePrefix={formatNoteLabel}
        onTransition={handleItemTransition}
        styles={styles}
      />
    ),
    [
      canKitchenCook,
      canServeDish,
      cookLabel,
      formatNoteLabel,
      handleItemTransition,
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

  const phoneListHeaderNode = (
    <View style={styles.phoneListHeader}>
      {heroServiceCard}
      {statusSelectorCard}
      {deviceAndAdminCard}
      {orderItemsControlsHeader}
    </View>
  );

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
              {heroServiceCard}
              {statusSelectorCard}
              {deviceAndAdminCard}
            </ScrollView>

            <View style={styles.landscapeRightPanel}>
              {orderItemsControlsHeader}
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
            ListHeaderComponent={phoneListHeaderNode}
            ListEmptyComponent={itemsEmptyComponent}
          />
        )}

        <AppBottomSheet
          visible={showAdminSheet}
          onClose={() => setShowAdminSheet(false)}
          title={t('table_detail.admin_tools_cta')}
          subtitle={t('table_detail.admin_tools_desc')}
          snapPoints={[0.68]}>
          <View style={styles.sheetContent}>
            <AppPress
              onPress={() => {
                setShowAdminSheet(false);
                if (table) {
                  NavigationService.navigate('DeviceLogsScreen', {
                    tableId: table.id,
                    tableCode: table.code,
                  });
                }
              }}
              style={styles.adminMenuRow}>
              <View style={[styles.tileIconBubble, styles.tileBubbleInfo]}>
                <IconTablet width={s(20)} height={s(20)} fill={theme.info} />
              </View>
              <AppText variant="body" weight="bold" style={styles.adminMenuLabel}>
                {t('table_detail.view_device_logs_cta')}
              </AppText>
            </AppPress>

            <AppPress onPress={handleOpenEditSheet} style={styles.adminMenuRow}>
              <View style={[styles.tileIconBubble, styles.tileBubblePrimary]}>
                <IconSettings width={s(20)} height={s(20)} fill={theme.primary} />
              </View>
              <AppText variant="body" weight="bold" style={styles.adminMenuLabel}>
                {t('table_detail.edit_table_cta')}
              </AppText>
            </AppPress>

            <AppPress onPress={handleToggleLockConfirm} style={styles.adminMenuRow}>
              <View
                style={[
                  styles.tileIconBubble,
                  table?.status === 'LOCKED' ? styles.tileBubbleSuccess : styles.tileBubbleWarning,
                ]}>
                <IconLock
                  width={s(20)}
                  height={s(20)}
                  fill={table?.status === 'LOCKED' ? theme.success : theme.warning}
                />
              </View>
              <AppText variant="body" weight="bold" style={styles.adminMenuLabel}>
                {table?.status === 'LOCKED'
                  ? t('table_detail.unlock_table_cta')
                  : t('table_detail.lock_table_cta')}
              </AppText>
            </AppPress>

            {table?.deviceBound ? (
              <AppPress
                onPress={() => {
                  setShowAdminSheet(false);
                  setRevokeReason('');
                  setShowRevokeSheet(true);
                }}
                style={[styles.adminMenuRow, styles.adminMenuRowDanger]}>
                <View style={[styles.tileIconBubble, styles.tileBubbleDanger]}>
                  <IconTablet width={s(20)} height={s(20)} fill={theme.error} />
                </View>
                <AppText variant="body" weight="bold" color="error" style={styles.adminMenuLabel}>
                  {t('table_detail.revoke_device_cta')}
                </AppText>
              </AppPress>
            ) : null}

            <AppPress
              onPress={handleDeleteTable}
              style={[styles.adminMenuRow, styles.adminMenuRowDanger]}>
              <View style={[styles.tileIconBubble, styles.tileBubbleDanger]}>
                <IconSettings width={s(20)} height={s(20)} fill={theme.error} />
              </View>
              <AppText variant="body" weight="bold" color="error" style={styles.adminMenuLabel}>
                {t('table_detail.delete_table_cta')}
              </AppText>
            </AppPress>
          </View>
        </AppBottomSheet>

        <AppBottomSheet
          visible={showEditSheet}
          onClose={() => setShowEditSheet(false)}
          title={t('table_detail.edit_table_title')}
          snapPoints={[isTabletLandscape ? 0.86 : 0.72]}>
          <View style={styles.sheetContent}>
            <View style={styles.sheetDualRow}>
              <AppTextInput
                label={t('table_detail.table_code_label')}
                value={editCode}
                onChangeText={setEditCode}
                autoCapitalize="characters"
                containerStyle={styles.sheetCodeCol}
              />
              <AppTextInput
                label={t('table_detail.capacity_label')}
                value={editCapacity}
                onChangeText={setEditCapacity}
                keyboardType="number-pad"
                containerStyle={styles.sheetCapacityCol}
              />
            </View>

            <AppTextInput
              label={t('table_detail.table_name_label')}
              value={editName}
              onChangeText={setEditName}
              containerStyle={styles.sheetInputCompact}
            />

            {floors.length > 0 ? (
              <View>
                <AppText variant="label" color="secondary" style={styles.sheetSectionLabel}>
                  {t('guest.area_filter_label')}
                </AppText>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.horizontalChipRow}>
                  {floors.map(floor => (
                    <AppTag
                      key={floor.id}
                      label={floor.name}
                      size="sm"
                      variant="soft"
                      tone="primary"
                      selected={editArea === floor.name}
                      onPress={() => setEditArea(floor.name)}
                    />
                  ))}
                </ScrollView>
              </View>
            ) : null}

            <AppTextInput
              label={t('table_detail.area_input_label')}
              value={editArea}
              onChangeText={setEditArea}
              containerStyle={styles.sheetInputCompact}
            />
            <AppButton title={t('floors.save_changes')} size="lg" onPress={handleSaveEditTable} />
          </View>
        </AppBottomSheet>

        <AppBottomSheet
          visible={showTransferSheet}
          onClose={() => setShowTransferSheet(false)}
          title={t('table_detail.transfer_sheet_title')}>
          <View style={styles.sheetContent}>
            <AppText variant="bodySm" color="secondary">
              {t('table_detail.transfer_sheet_desc', { name: table?.name ?? '' })}
            </AppText>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalChipRow}>
              {SEAT_FILTER_OPTIONS.map(cap => (
                <AppTag
                  key={cap ?? 'all'}
                  label={
                    cap
                      ? t('table_detail.transfer_seats_min', { count: cap })
                      : t('table_detail.transfer_seats_all')
                  }
                  size="sm"
                  variant="soft"
                  tone="success"
                  selected={transferMinCapacity === cap}
                  onPress={() => {
                    setTransferMinCapacity(cap);
                    loadTransferTargets(transferAreaFilter, cap);
                  }}
                />
              ))}
            </ScrollView>

            {floors.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalChipRow}>
                <AppTag
                  label={t('guest.filter_all')}
                  size="sm"
                  variant="outline"
                  tone="primary"
                  selected={transferAreaFilter === undefined}
                  onPress={() => {
                    setTransferAreaFilter(undefined);
                    loadTransferTargets(undefined, transferMinCapacity);
                  }}
                />
                {floors.map(floor => (
                  <AppTag
                    key={floor.id}
                    label={floor.name}
                    size="sm"
                    variant="outline"
                    tone="primary"
                    selected={transferAreaFilter === floor.name}
                    onPress={() => {
                      setTransferAreaFilter(floor.name);
                      loadTransferTargets(floor.name, transferMinCapacity);
                    }}
                  />
                ))}
              </ScrollView>
            ) : null}

            {loadingTransferTargets ? (
              <View style={styles.sheetLoader}>
                <ActivityIndicator color={theme.primary} />
              </View>
            ) : availableTables.length === 0 ? (
              <EmptyState
                title={t('table_detail.no_available_transfer_title')}
                description={t('table_detail.no_available_transfer_desc')}
              />
            ) : (
              <View style={styles.transferListContent}>
                {availableTables.map(candidate => (
                  <AppPress
                    key={candidate.id}
                    onPress={() => handleConfirmTransfer(candidate)}
                    style={styles.transferOptionCard}>
                    <View style={styles.transferOptionInfo}>
                      <AppText variant="body" weight="bold">
                        {candidate.name}
                      </AppText>
                      <AppText variant="caption" color="secondary">
                        {candidate.code} • {candidate.area} •{' '}
                        {t('table_detail.seats_count', { count: candidate.capacity })}
                      </AppText>
                    </View>
                    <AppTag
                      label={t('table_detail.select_transfer_target')}
                      tone="success"
                      variant="soft"
                      size="sm"
                    />
                  </AppPress>
                ))}
              </View>
            )}
          </View>
        </AppBottomSheet>

        <AppBottomSheet
          visible={showRevokeSheet}
          onClose={() => setShowRevokeSheet(false)}
          title={t('table_detail.revoke_device_cta')}
          snapPoints={[0.58]}>
          <View style={styles.sheetContent}>
            <AppText variant="bodySm" color="secondary">
              {t('table_detail.revoke_device_desc', {
                device: table?.boundDeviceName || table?.boundDeviceId || '-',
                name: table?.name ?? '',
              })}
            </AppText>
            <AppTextInput
              label={t('table_detail.revoke_reason_label')}
              value={revokeReason}
              onChangeText={setRevokeReason}
              placeholder={t('table_detail.revoke_reason_placeholder')}
              containerStyle={styles.sheetInputCompact}
            />
            <AppButton
              title={t('table_detail.confirm_revoke_cta')}
              size="lg"
              color={theme.error}
              onPress={handleConfirmRevokeDevice}
            />
          </View>
        </AppBottomSheet>
      </View>
    </AppScreen>
  );
};

export default memo(TableDetailScreen);
