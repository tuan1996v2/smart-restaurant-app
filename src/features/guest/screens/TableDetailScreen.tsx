import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import type { StaticScreenProps } from '@react-navigation/native';
import { useIsFocused } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppPress from '@/components/ui/appPress/AppPress';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import AppTextInput from '@/components/ui/appTextInput/AppTextInput';
import AppBottomSheet from '@/components/ui/bottomSheet/AppBottomSheet';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import { toast, useAlertStore } from '@/components/ui/alert/useAlertStore';
import { GlobalLoading } from '@/store/useLoadingStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useStyles } from '@/theme/useStyles';
import { useResponsive } from '@/theme/Responsive';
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
import { createTableDetailStyles } from './TableDetailScreen.styles';

type Props = StaticScreenProps<{
  tableId: number;
}>;

const TABLE_STATUS_OPTIONS = [
  { status: 'AVAILABLE', labelKey: 'guest.table_available' },
  { status: 'OCCUPIED', labelKey: 'guest.table_occupied' },
  { status: 'RESERVED', labelKey: 'guest.table_reserved' },
] as const;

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

const TableDetailScreen: React.FC<Props> = ({ route }) => {
  const { tableId } = route.params;
  const { t } = useTranslation();
  const isFocused = useIsFocused();
  const styles = useStyles(createTableDetailStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const { isTablet, isTabletLandscape } = useResponsive();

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
    async (refresh = false) => {
      if (refresh) {
        setIsRefreshing(true);
      } else {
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
      loadDetail(false);
    }
  }, [isFocused, loadDetail]);

  const itemStats = useMemo(() => {
    const items = order?.items ?? [];
    const total = items.reduce((sum, entry) => sum + entry.quantity, 0);
    const served = items
      .filter(entry => entry.kitchenStatus === 'SERVED')
      .reduce((sum, entry) => sum + entry.quantity, 0);
    return { total, served, remaining: Math.max(0, total - served) };
  }, [order]);

  const handleOrderForTable = useCallback(() => {
    if (!table) return;
    startStaffOrder(table, order?.id ?? null);
    NavigationService.navigate('MenuScreen', { staffMode: true });
  }, [order?.id, startStaffOrder, table]);

  const handleChangeTableStatus = useCallback(
    async (nextStatus: TableStatus) => {
      if (!table || table.status === nextStatus) return;
      GlobalLoading.show(t('table_detail.updating_status'));
      try {
        const updated = await guestApi.updateTableStatus(table.id, nextStatus);
        setTable(updated);
        if (boundTableId === updated.id) {
          syncBoundTable(updated);
        }
        toast.success(t('table_detail.status_updated', { status: updated.statusLabel }));
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        GlobalLoading.hide();
      }
    },
    [boundTableId, syncBoundTable, t, table],
  );

  const handleRequestPayment = useCallback(async () => {
    if (!order) return;
    GlobalLoading.show(t('table_detail.sending_payment_request'));
    try {
      const updated = await guestApi.requestPayment(order.id);
      setOrder(updated);
      toast.success(t('guest.payment_requested_success'));
      await loadDetail(true);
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
        await kitchenApi.updateItemStatus(item.id, nextStatus);
        await loadDetail(true);
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        setUpdatingItemId(null);
      }
    },
    [loadDetail],
  );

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
    useAlertStore.getState().showAlert({
      title: t('table_detail.delete_table_title'),
      content: t('table_detail.delete_table_confirm', { name: table.name }),
      buttons: [
        {
          text: t('biometrics.cancel', { defaultValue: 'Hủy' }),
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
    async (area?: string) => {
      setLoadingTransferTargets(true);
      try {
        const res = await guestApi.searchTables({
          status: 'AVAILABLE',
          area,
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
    setShowTransferSheet(true);
    loadTransferTargets(undefined);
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

  const leftPanelContent = table ? (
    <>
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.titleWrap}>
            <AppText variant="caption" color="secondary" weight="semibold">
              {table.code} • {table.area}
            </AppText>
            <AppText variant={isTablet ? 'h1' : 'h2'}>{table.name}</AppText>
          </View>
          <AppTag
            label={table.statusLabel}
            tone={getTableTone(table.status)}
            variant="soft"
            size={isTablet ? 'lg' : 'md'}
          />
        </View>

        <View style={styles.metaGrid}>
          <View style={styles.metaPill}>
            <AppText variant="caption" color="secondary">
              {t('table_detail.capacity_label')}
            </AppText>
            <AppText variant="body" weight="bold">
              {t('table_detail.seats_count', { count: table.capacity })}
            </AppText>
          </View>
          {order ? (
            <View style={styles.metaPill}>
              <AppText variant="caption" color="secondary">
                {t('table_detail.order_code_label')}
              </AppText>
              <AppText variant="body" weight="bold">
                {order.orderCode}
              </AppText>
            </View>
          ) : null}
          {order ? (
            <View style={styles.metaPill}>
              <AppText variant="caption" color="secondary">
                {t('guest.total_amount')}
              </AppText>
              <AppText variant="body" weight="bold" color="primary">
                {formatCurrency(order.totalAmount)}
              </AppText>
            </View>
          ) : null}
        </View>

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

        <View style={styles.actionGroup}>
          {canOperateTable && table.status !== 'LOCKED' ? (
            <AppButton
              title={
                order
                  ? t('table_detail.add_items_for_table')
                  : t('table_detail.create_order_for_table')
              }
              size={isTablet ? 'lg' : 'md'}
              onPress={handleOrderForTable}
            />
          ) : null}

          {canTransferTable ? (
            <AppButton
              title={t('table_detail.transfer_table_cta')}
              size={isTablet ? 'md' : 'sm'}
              color={theme.info}
              onPress={handleOpenTransferSheet}
            />
          ) : null}

          {order?.status === 'OPEN' ? (
            <View style={styles.dualActionRow}>
              {canOperateTable && !order.paymentRequested ? (
                <AppButton
                  title={t('guest.request_payment_cta')}
                  size={isTablet ? 'md' : 'sm'}
                  color={theme.warning}
                  onPress={handleRequestPayment}
                  style={styles.flexBtn}
                />
              ) : null}
              {canCheckout ? (
                <AppButton
                  title={t('cashier.checkout_button')}
                  size={isTablet ? 'md' : 'sm'}
                  color={theme.success}
                  onPress={() => NavigationService.navigate('CashierScreen')}
                  style={styles.flexBtn}
                />
              ) : null}
            </View>
          ) : null}
        </View>
      </View>

      {canOperateTable || isManagerOrAdmin || canBindIpad ? (
        <View style={styles.card}>
          {canOperateTable ? (
            <>
              <AppText variant="h3">{t('table_detail.change_status_title')}</AppText>
              <View style={styles.statusChipsRow}>
                {TABLE_STATUS_OPTIONS.map(option => (
                  <AppTag
                    key={option.status}
                    label={t(option.labelKey)}
                    size={isTablet ? 'lg' : 'md'}
                    variant={table.status === option.status ? 'solid' : 'outline'}
                    tone="primary"
                    selected={table.status === option.status}
                    onPress={() => handleChangeTableStatus(option.status)}
                  />
                ))}
              </View>
            </>
          ) : null}

          {isManagerOrAdmin ? (
            <>
              <View style={styles.divider} />
              <AppButton
                title={
                  table.status === 'LOCKED'
                    ? t('table_detail.unlock_table_cta')
                    : t('table_detail.lock_table_cta')
                }
                size={isTablet ? 'md' : 'sm'}
                color={table.status === 'LOCKED' ? theme.success : theme.error}
                onPress={() =>
                  handleChangeTableStatus(table.status === 'LOCKED' ? 'AVAILABLE' : 'LOCKED')
                }
              />
              <View style={styles.dualActionRow}>
                <AppButton
                  title={t('table_detail.edit_table_cta')}
                  size={isTablet ? 'md' : 'sm'}
                  color={theme.info}
                  onPress={handleOpenEditSheet}
                  style={styles.flexBtn}
                />
                <AppButton
                  title={t('table_detail.delete_table_cta')}
                  size={isTablet ? 'md' : 'sm'}
                  color={theme.error}
                  onPress={handleDeleteTable}
                  style={styles.flexBtn}
                />
              </View>
            </>
          ) : null}

          {canBindIpad || isManagerOrAdmin ? (
            <>
              <View style={styles.divider} />
              <View style={styles.deviceInfoBox}>
                <AppText variant="label" color="secondary">
                  {t('table_detail.bound_device_section_title')}
                </AppText>
                {table.deviceBound ? (
                  <>
                    <AppText variant="bodySm" weight="bold">
                      {table.boundDeviceName || table.boundDeviceId}
                    </AppText>
                    <AppText variant="caption" color="secondary">
                      {t('table_detail.bound_device_meta', {
                        by: table.boundByName || '-',
                        time: table.boundAt ? formatDate(table.boundAt, 'DD/MM/YYYY HH:mm') : '-',
                      })}
                    </AppText>
                    {table.boundDeviceId ? (
                      <AppText variant="caption" color="secondary">
                        ID: {table.boundDeviceId}
                      </AppText>
                    ) : null}
                  </>
                ) : (
                  <AppText variant="bodySm" color="secondary">
                    {t('table_detail.no_device_bound')}
                  </AppText>
                )}
              </View>

              {canBindIpad ? (
                <AppButton
                  title={
                    isBoundHere
                      ? t('table_detail.rebind_ipad_cta')
                      : t('table_detail.bind_ipad_cta')
                  }
                  size={isTablet ? 'md' : 'sm'}
                  color={theme.info}
                  onPress={handleBindThisIpad}
                />
              ) : null}

              {isManagerOrAdmin ? (
                <View style={styles.dualActionRow}>
                  {table.deviceBound ? (
                    <AppButton
                      title={t('table_detail.revoke_device_cta')}
                      size={isTablet ? 'md' : 'sm'}
                      color={theme.error}
                      onPress={() => {
                        setRevokeReason('');
                        setShowRevokeSheet(true);
                      }}
                      style={styles.flexBtn}
                    />
                  ) : null}
                  <AppButton
                    title={t('table_detail.view_device_logs_cta')}
                    size={isTablet ? 'md' : 'sm'}
                    color={theme.info}
                    onPress={() =>
                      NavigationService.navigate('DeviceLogsScreen', {
                        tableId: table.id,
                        tableCode: table.code,
                      })
                    }
                    style={styles.flexBtn}
                  />
                </View>
              ) : null}
            </>
          ) : null}
        </View>
      ) : null}
    </>
  ) : null;

  const orderItemsPanel = order ? (
    <>
      <View style={styles.sectionHeaderRow}>
        <AppText variant={isTablet ? 'h2' : 'h3'}>
          {t('guest.ordered_items_title', { count: order.items.length })}
        </AppText>
        <AppTag
          label={t('table_detail.served_summary', {
            served: itemStats.served,
            total: itemStats.total,
          })}
          tone={itemStats.remaining === 0 ? 'success' : 'warning'}
          variant="soft"
          size={isTablet ? 'md' : 'sm'}
        />
      </View>

      {order.items.map(item => {
        const status = item.kitchenStatus ?? 'PENDING';
        const isUpdating = updatingItemId === item.id;
        return (
          <View
            key={item.id}
            style={[styles.itemCard, status === 'SERVED' && styles.itemCardServed]}>
            <View style={styles.rowBetween}>
              <View style={styles.titleWrap}>
                <AppText variant={isTablet ? 'h3' : 'body'} weight="bold">
                  {item.itemName}
                </AppText>
                <AppText variant={isTablet ? 'bodySm' : 'caption'} color="secondary">
                  {formatCurrency(item.unitPrice)} x {item.quantity} ={' '}
                  {formatCurrency(item.lineTotal)}
                </AppText>
              </View>
              <AppTag
                label={item.kitchenStatusLabel || status}
                tone={getKitchenTone(status)}
                variant="soft"
                size={isTablet ? 'md' : 'sm'}
              />
            </View>

            {item.note ? (
              <AppText variant="caption" color="secondary">
                {t('guest.note_prefix', { note: item.note })}
              </AppText>
            ) : null}

            <View style={styles.itemActionRow}>
              {status === 'PENDING' && canKitchenCook ? (
                <AppButton
                  title={t('kitchen.action_cook')}
                  size="sm"
                  loading={isUpdating}
                  onPress={() => handleItemTransition(item, 'COOKING')}
                />
              ) : null}
              {status === 'COOKING' && canKitchenCook ? (
                <AppButton
                  title={t('kitchen.action_ready')}
                  size="sm"
                  color={theme.info}
                  loading={isUpdating}
                  onPress={() => handleItemTransition(item, 'READY')}
                />
              ) : null}
              {status === 'READY' && canServeDish ? (
                <AppButton
                  title={t('kitchen.action_serve')}
                  size="sm"
                  color={theme.success}
                  loading={isUpdating}
                  onPress={() => handleItemTransition(item, 'SERVED')}
                />
              ) : null}
            </View>
          </View>
        );
      })}
    </>
  ) : table ? (
    <EmptyState
      title={t('table_detail.no_open_order_title')}
      description={t('table_detail.no_open_order_desc')}
      actionLabel={
        canOperateTable && table.status !== 'LOCKED'
          ? t('table_detail.create_order_for_table')
          : t('guest.reload')
      }
      onAction={
        canOperateTable && table.status !== 'LOCKED' ? handleOrderForTable : () => loadDetail(true)
      }
    />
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
            onAction={() => loadDetail(false)}
          />
        ) : isTabletLandscape ? (
          <View style={styles.landscapeShell}>
            <ScrollView
              style={styles.landscapeLeftPanel}
              contentContainerStyle={styles.landscapeLeftContent}
              showsVerticalScrollIndicator={false}>
              {leftPanelContent}
            </ScrollView>

            <ScrollView
              style={styles.landscapeRightPanel}
              contentContainerStyle={styles.landscapeRightContent}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={() => loadDetail(true)}
                  tintColor={theme.primary}
                />
              }
              showsVerticalScrollIndicator={false}>
              {orderItemsPanel}
            </ScrollView>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={() => loadDetail(true)}
                tintColor={theme.primary}
              />
            }
            showsVerticalScrollIndicator={false}>
            {leftPanelContent}
            {orderItemsPanel}
          </ScrollView>
        )}

        <AppBottomSheet
          visible={showEditSheet}
          onClose={() => setShowEditSheet(false)}
          title={t('table_detail.edit_table_title')}>
          <View style={styles.sheetContent}>
            <AppTextInput
              label={t('table_detail.table_code_label')}
              value={editCode}
              onChangeText={setEditCode}
              autoCapitalize="characters"
            />
            <AppTextInput
              label={t('table_detail.table_name_label')}
              value={editName}
              onChangeText={setEditName}
            />
            {floors.length > 0 ? (
              <View>
                <AppText variant="label" color="secondary" style={styles.sheetSectionLabel}>
                  {t('guest.area_filter_label')}
                </AppText>
                <View style={styles.statusChipsRow}>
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
                </View>
              </View>
            ) : null}
            <AppTextInput
              label={t('table_detail.area_input_label')}
              value={editArea}
              onChangeText={setEditArea}
            />
            <AppTextInput
              label={t('table_detail.capacity_label')}
              value={editCapacity}
              onChangeText={setEditCapacity}
              keyboardType="number-pad"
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

            {floors.length > 0 ? (
              <View style={styles.statusChipsRow}>
                <AppTag
                  label={t('guest.filter_all')}
                  size="sm"
                  variant="soft"
                  tone="primary"
                  selected={transferAreaFilter === undefined}
                  onPress={() => {
                    setTransferAreaFilter(undefined);
                    loadTransferTargets(undefined);
                  }}
                />
                {floors.map(floor => (
                  <AppTag
                    key={floor.id}
                    label={floor.name}
                    size="sm"
                    variant="soft"
                    tone="primary"
                    selected={transferAreaFilter === floor.name}
                    onPress={() => {
                      setTransferAreaFilter(floor.name);
                      loadTransferTargets(floor.name);
                    }}
                  />
                ))}
              </View>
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
              <ScrollView
                style={styles.transferList}
                contentContainerStyle={styles.transferListContent}>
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
              </ScrollView>
            )}
          </View>
        </AppBottomSheet>

        <AppBottomSheet
          visible={showRevokeSheet}
          onClose={() => setShowRevokeSheet(false)}
          title={t('table_detail.revoke_device_cta')}>
          <View style={styles.sheetContent}>
            <AppText variant="bodySm" color="secondary">
              {t('table_detail.revoke_device_desc', {
                device: table?.boundDeviceName || table?.boundDeviceId || '',
                name: table?.name || '',
              })}
            </AppText>
            <AppTextInput
              label={t('table_detail.revoke_reason_label')}
              value={revokeReason}
              onChangeText={setRevokeReason}
              placeholder={t('table_detail.revoke_reason_placeholder')}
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
