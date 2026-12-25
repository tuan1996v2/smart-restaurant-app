import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import AppTextInput from '@/components/ui/appTextInput/AppTextInput';
import AppBottomSheet from '@/components/ui/bottomSheet/AppBottomSheet';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import VietQrPreviewBox from '@/features/guest/components/order/VietQrPreviewBox';
import { toast, useAlertStore } from '@/components/ui/alert/useAlertStore';
import { GlobalLoading } from '@/store/useLoadingStore';
import { useRealtimeReload } from '@/features/realtime';
import { useStyles } from '@/theme/useStyles';
import { useResponsive } from '@/theme/Responsive';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { normalizeApiError } from '@/api/apiClient';
import type { OrderResponse, PaymentMethod, PaymentResponse, VietQrResponse } from '@/api/types';
import NavigationService from '@/navigation/NavigationService';
import {
  FLASHLIST_STABLE_CONFIG,
  isSameOrderSnapshot,
  mergeUniqueById,
} from '@/features/guest/utils/snapshotEquality';
import { cashierApi } from '../api/cashierApi';
import { createCashierStyles } from './CashierScreen.styles';

const CHECKOUT_SNAP_POINTS = [0.78, 0.92];

type CashierTab = 'pending' | 'history';

type PagedListState<T> = {
  items: T[];
  page: number;
  last: boolean;
  loading: boolean;
  refreshing: boolean;
  loadingMore: boolean;
};

const createInitialPagedState = <T,>(initialLoading = false): PagedListState<T> => ({
  items: [],
  page: 0,
  last: false,
  loading: initialLoading,
  refreshing: false,
  loadingMore: false,
});

const isSameOrdersList = (a: OrderResponse[], b: OrderResponse[]): boolean => {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (!isSameOrderSnapshot(a[i], b[i])) return false;
  }
  return true;
};

const isSamePaymentsList = (a: PaymentResponse[], b: PaymentResponse[]): boolean => {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (
      a[i].id !== b[i].id ||
      a[i].orderId !== b[i].orderId ||
      a[i].finalAmount !== b[i].finalAmount ||
      a[i].method !== b[i].method
    ) {
      return false;
    }
  }
  return true;
};

const PAYMENT_METHODS = [
  { labelKey: 'cashier.method_cash', value: 'CASH' },
  { labelKey: 'cashier.method_transfer', value: 'BANK_TRANSFER' },
  { labelKey: 'cashier.method_card', value: 'CARD' },
] as const;

const PAGE_SIZE = 20;

const CashierScreen: React.FC = () => {
  const { t } = useTranslation();
  const styles = useStyles(createCashierStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const { isTablet, width } = useResponsive();
  const numColumns = width >= 720 ? 2 : 1;

  const [activeTab, setActiveTab] = useState<CashierTab>('pending');
  const hasLoadedOrdersRef = useRef(false);
  const hasLoadedPaymentsRef = useRef(false);
  const isFetchingMoreOrdersRef = useRef(false);
  const isFetchingMorePaymentsRef = useRef(false);

  const [ordersState, setOrdersState] = useState<PagedListState<OrderResponse>>(() =>
    createInitialPagedState<OrderResponse>(true),
  );
  const [paymentsState, setPaymentsState] = useState<PagedListState<PaymentResponse>>(() =>
    createInitialPagedState<PaymentResponse>(false),
  );
  const [methodFilter, setMethodFilter] = useState<PaymentMethod | undefined>(undefined);

  // Checkout BottomSheet state
  const [checkoutOrder, setCheckoutOrder] = useState<OrderResponse | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('CASH');
  const [vatInput, setVatInput] = useState('8');
  const [discountInput, setDiscountInput] = useState('0');
  const [vietQrData, setVietQrData] = useState<VietQrResponse | null>(null);
  const [isQrLoading, setIsQrLoading] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);
  const ordersGenRef = useRef(0);
  const paymentsGenRef = useRef(0);

  const fetchOpenOrders = useCallback(
    async (nextPage: number, modeType: 'initial' | 'refresh' | 'more' | 'silent') => {
      if (modeType === 'more') {
        if (isFetchingMoreOrdersRef.current) return;
        isFetchingMoreOrdersRef.current = true;
        setOrdersState(prev => (prev.loadingMore ? prev : { ...prev, loadingMore: true }));
      } else {
        ordersGenRef.current += 1;
        isFetchingMoreOrdersRef.current = false;
        if (modeType === 'initial') {
          setOrdersState(prev => (prev.loading ? prev : { ...prev, loading: true }));
        } else if (modeType === 'refresh') {
          setOrdersState(prev => (prev.refreshing ? prev : { ...prev, refreshing: true }));
        }
      }

      const gen = ordersGenRef.current;

      try {
        const res = await cashierApi.getOpenOrders(nextPage, PAGE_SIZE);
        if (gen !== ordersGenRef.current) return;
        hasLoadedOrdersRef.current = true;
        setOrdersState(prev => {
          const nextItems = nextPage === 0 ? res.content : mergeUniqueById(prev.items, res.content);
          const itemsUnchanged = nextPage === 0 && isSameOrdersList(prev.items, nextItems);
          if (
            itemsUnchanged &&
            prev.page === res.page &&
            prev.last === res.last &&
            !prev.loading &&
            !prev.refreshing &&
            !prev.loadingMore
          ) {
            return prev;
          }
          return {
            items: itemsUnchanged ? prev.items : nextItems,
            page: res.page,
            last: res.last,
            loading: false,
            refreshing: false,
            loadingMore: false,
          };
        });
      } catch (error) {
        if (gen !== ordersGenRef.current) return;
        toast.error(normalizeApiError(error).message);
        setOrdersState(prev =>
          prev.loading || prev.refreshing || prev.loadingMore
            ? { ...prev, loading: false, refreshing: false, loadingMore: false }
            : prev,
        );
      } finally {
        if (modeType === 'more' && gen === ordersGenRef.current) {
          isFetchingMoreOrdersRef.current = false;
        }
      }
    },
    [],
  );

  const fetchPayments = useCallback(
    async (nextPage: number, modeType: 'initial' | 'refresh' | 'more' | 'silent') => {
      if (modeType === 'more') {
        if (isFetchingMorePaymentsRef.current) return;
        isFetchingMorePaymentsRef.current = true;
        setPaymentsState(prev => (prev.loadingMore ? prev : { ...prev, loadingMore: true }));
      } else {
        paymentsGenRef.current += 1;
        isFetchingMorePaymentsRef.current = false;
        if (modeType === 'initial') {
          setPaymentsState(prev => (prev.loading ? prev : { ...prev, loading: true }));
        } else if (modeType === 'refresh') {
          setPaymentsState(prev => (prev.refreshing ? prev : { ...prev, refreshing: true }));
        }
      }

      const gen = paymentsGenRef.current;

      try {
        const res = await cashierApi.searchPayments({
          method: methodFilter,
          page: nextPage,
          size: PAGE_SIZE,
        });
        if (gen !== paymentsGenRef.current) return;
        hasLoadedPaymentsRef.current = true;
        setPaymentsState(prev => {
          const nextItems = nextPage === 0 ? res.content : mergeUniqueById(prev.items, res.content);
          const itemsUnchanged = nextPage === 0 && isSamePaymentsList(prev.items, nextItems);
          if (
            itemsUnchanged &&
            prev.page === res.page &&
            prev.last === res.last &&
            !prev.loading &&
            !prev.refreshing &&
            !prev.loadingMore
          ) {
            return prev;
          }
          return {
            items: itemsUnchanged ? prev.items : nextItems,
            page: res.page,
            last: res.last,
            loading: false,
            refreshing: false,
            loadingMore: false,
          };
        });
      } catch (error) {
        if (gen !== paymentsGenRef.current) return;
        toast.error(normalizeApiError(error).message);
        setPaymentsState(prev =>
          prev.loading || prev.refreshing || prev.loadingMore
            ? { ...prev, loading: false, refreshing: false, loadingMore: false }
            : prev,
        );
      } finally {
        if (modeType === 'more' && gen === paymentsGenRef.current) {
          isFetchingMorePaymentsRef.current = false;
        }
      }
    },
    [methodFilter],
  );

  useFocusEffect(
    useCallback(() => {
      if (activeTab === 'pending') {
        fetchOpenOrders(0, hasLoadedOrdersRef.current ? 'silent' : 'initial');
      } else {
        fetchPayments(0, hasLoadedPaymentsRef.current ? 'silent' : 'initial');
      }
    }, [activeTab, fetchOpenOrders, fetchPayments]),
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
      if (activeTab === 'pending') {
        fetchOpenOrders(0, 'silent');
      } else {
        fetchPayments(0, 'silent');
      }
    },
  );

  const checkoutPreview = useMemo(() => {
    const subtotal = checkoutOrder?.totalAmount ?? 0;
    const vatPct = Math.max(0, Number.parseFloat(vatInput) || 0);
    const discount = Math.max(0, Number.parseFloat(discountInput) || 0);
    const vatAmount = Math.round((subtotal * vatPct) / 100);
    const finalAmount = Math.max(0, subtotal + vatAmount - discount);
    return { subtotal, vatPct, vatAmount, discount, finalAmount };
  }, [checkoutOrder?.totalAmount, discountInput, vatInput]);

  const qrRequestSeqRef = useRef(0);

  const loadCheckoutQr = useCallback(async (orderId: number, vatPct: number, discount: number) => {
    const seq = ++qrRequestSeqRef.current;
    setIsQrLoading(true);
    setQrError(null);
    try {
      const res = await cashierApi.getVietQr(orderId, vatPct, discount);
      if (seq !== qrRequestSeqRef.current) return;
      setVietQrData(res);
    } catch (error) {
      if (seq !== qrRequestSeqRef.current) return;
      setQrError(normalizeApiError(error).message);
    } finally {
      if (seq === qrRequestSeqRef.current) {
        setIsQrLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!checkoutOrder || selectedMethod !== 'BANK_TRANSFER') {
      qrRequestSeqRef.current += 1;
      setVietQrData(null);
      setQrError(null);
      setIsQrLoading(false);
      return;
    }

    const timer = setTimeout(() => {
      loadCheckoutQr(checkoutOrder.id, checkoutPreview.vatPct, checkoutPreview.discount);
    }, 250);

    return () => {
      clearTimeout(timer);
      qrRequestSeqRef.current += 1;
    };
  }, [
    checkoutOrder,
    checkoutPreview.discount,
    checkoutPreview.vatPct,
    loadCheckoutQr,
    selectedMethod,
  ]);

  const handleCancelOrder = useCallback(
    (order: OrderResponse) => {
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
                await cashierApi.cancelOrder(order.id);
                toast.success(t('order_cancel.order_cancelled_success'));
                fetchOpenOrders(0, 'silent');
              } catch (error) {
                const apiErr = normalizeApiError(error);
                if (apiErr.status === 409) {
                  toast.warning(apiErr.message);
                  fetchOpenOrders(0, 'silent');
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
    },
    [fetchOpenOrders, t],
  );

  const openCheckoutSheet = useCallback((order: OrderResponse) => {
    setCheckoutOrder(order);
    setSelectedMethod('CASH');
    setVatInput('8');
    setDiscountInput('0');
  }, []);

  const closeCheckoutSheet = useCallback(() => {
    qrRequestSeqRef.current += 1;
    setCheckoutOrder(null);
    setVietQrData(null);
    setQrError(null);
    setIsQrLoading(false);
  }, []);

  const handleConfirmCheckout = useCallback(async () => {
    if (!checkoutOrder) return;
    GlobalLoading.show(t('cashier.processing_payment'));
    try {
      const payment = await cashierApi.checkout({
        orderId: checkoutOrder.id,
        method: selectedMethod,
        vatPercent: checkoutPreview.vatPct,
        discountAmount: checkoutPreview.discount,
      });
      toast.success(t('cashier.checkout_success', { amount: formatCurrency(payment.finalAmount) }));
      setCheckoutOrder(null);
      fetchOpenOrders(0, 'silent');
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      GlobalLoading.hide();
    }
  }, [
    checkoutOrder,
    checkoutPreview.discount,
    checkoutPreview.vatPct,
    fetchOpenOrders,
    selectedMethod,
    t,
  ]);

  const renderOrderItem = useCallback(
    ({ item }: { item: OrderResponse }) => (
      <View style={styles.cardWrapper}>
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <AppText variant="h3">{item.orderCode}</AppText>
            {item.paymentRequested ? (
              <AppTag
                label={t('table_detail.payment_badge')}
                tone="error"
                variant="soft"
                size="sm"
              />
            ) : (
              <AppTag label={item.statusLabel} tone="warning" variant="soft" size="sm" />
            )}
          </View>
          <View style={styles.rowBetween}>
            <AppText variant="bodySm" color="secondary">
              {item.tableName || t('kitchen.table_fallback', { id: item.tableId })}
            </AppText>
            <AppText variant="h3" color="primary">
              {formatCurrency(item.totalAmount)}
            </AppText>
          </View>
          {item.createdAt ? (
            <AppText variant="caption" color="secondary">
              {formatDate(item.createdAt, 'DD/MM/YYYY HH:mm')}
            </AppText>
          ) : null}
          <View style={styles.cardActions}>
            <AppButton
              title={t('cashier.view_detail')}
              size="sm"
              color={theme.info}
              onPress={() =>
                NavigationService.navigate('OrderDetailScreen', {
                  orderId: item.id,
                  staffMode: true,
                })
              }
              style={styles.actionBtn}
            />
            <AppButton
              title={t('cashier.checkout_button')}
              size="sm"
              onPress={() => openCheckoutSheet(item)}
              style={styles.actionBtn}
            />
            <AppTag
              label={t('order_cancel.cancel_short')}
              tone="error"
              variant="soft"
              size="md"
              onPress={() => handleCancelOrder(item)}
            />
          </View>
        </View>
      </View>
    ),
    [handleCancelOrder, openCheckoutSheet, styles, t, theme.info],
  );

  const renderPaymentItem = useCallback(
    ({ item }: { item: PaymentResponse }) => (
      <View style={styles.cardWrapper}>
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <AppText variant="h3">
              #{item.id} • Order #{item.orderId}
            </AppText>
            <AppTag label={item.methodLabel} tone="success" variant="soft" size="sm" />
          </View>
          <View style={styles.rowBetween}>
            <AppText variant="caption" color="secondary">
              {t('cashier.subtotal_vat', {
                subtotal: formatCurrency(item.subtotal),
                vat: formatCurrency(item.vatAmount),
              })}
            </AppText>
            <AppText variant="h3" color="primary">
              {formatCurrency(item.finalAmount)}
            </AppText>
          </View>
          <View style={styles.rowBetween}>
            <AppText variant="caption" color="secondary">
              {t('cashier.discount_value', { discount: formatCurrency(item.discountAmount) })}
            </AppText>
            {item.createdAt ? (
              <AppText variant="caption" color="secondary">
                {formatDate(item.createdAt, 'DD/MM/YYYY HH:mm')}
              </AppText>
            ) : null}
          </View>
        </View>
      </View>
    ),
    [styles, t],
  );

  const orderKeyExtractor = useCallback((item: OrderResponse) => String(item.id), []);
  const paymentKeyExtractor = useCallback((item: PaymentResponse) => String(item.id), []);
  const getOrderItemType = useCallback(
    (item: OrderResponse) => (item.paymentRequested ? 'requested' : 'open'),
    [],
  );
  const getPaymentItemType = useCallback((item: PaymentResponse) => item.method, []);

  const handleLoadMoreOrders = useCallback(() => {
    if (
      ordersState.loading ||
      ordersState.refreshing ||
      ordersState.loadingMore ||
      ordersState.last ||
      isFetchingMoreOrdersRef.current
    ) {
      return;
    }
    fetchOpenOrders(ordersState.page + 1, 'more');
  }, [
    fetchOpenOrders,
    ordersState.last,
    ordersState.loading,
    ordersState.loadingMore,
    ordersState.page,
    ordersState.refreshing,
  ]);

  const handleLoadMorePayments = useCallback(() => {
    if (
      paymentsState.loading ||
      paymentsState.refreshing ||
      paymentsState.loadingMore ||
      paymentsState.last ||
      isFetchingMorePaymentsRef.current
    ) {
      return;
    }
    fetchPayments(paymentsState.page + 1, 'more');
  }, [
    fetchPayments,
    paymentsState.last,
    paymentsState.loading,
    paymentsState.loadingMore,
    paymentsState.page,
    paymentsState.refreshing,
  ]);

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader title={t('cashier.title')} subtitle={t('cashier.subtitle')} />

        <View style={styles.tabRow}>
          <AppTag
            label={t('cashier.tab_pending')}
            tone="primary"
            variant="soft"
            size={isTablet ? 'lg' : 'md'}
            selected={activeTab === 'pending'}
            onPress={() => setActiveTab('pending')}
          />
          <AppTag
            label={t('cashier.tab_history')}
            tone="primary"
            variant="soft"
            size={isTablet ? 'lg' : 'md'}
            selected={activeTab === 'history'}
            onPress={() => setActiveTab('history')}
          />
        </View>

        {activeTab === 'history' ? (
          <View style={styles.filterRow}>
            <AppTag
              label={t('guest.filter_all')}
              size="sm"
              tone="primary"
              variant="outline"
              selected={methodFilter === undefined}
              onPress={() => setMethodFilter(undefined)}
            />
            {PAYMENT_METHODS.map(item => (
              <AppTag
                key={item.value}
                label={t(item.labelKey)}
                size="sm"
                tone="primary"
                variant="outline"
                selected={methodFilter === item.value}
                onPress={() => setMethodFilter(item.value)}
              />
            ))}
          </View>
        ) : null}

        {activeTab === 'pending' ? (
          <FlashList
            data={ordersState.items}
            numColumns={numColumns}
            key={`pending-${numColumns}`}
            keyExtractor={orderKeyExtractor}
            renderItem={renderOrderItem}
            getItemType={getOrderItemType}
            maintainVisibleContentPosition={FLASHLIST_STABLE_CONFIG}
            drawDistance={600}
            scrollEventThrottle={8}
            contentContainerStyle={styles.listContent}
            onEndReached={handleLoadMoreOrders}
            onEndReachedThreshold={0.35}
            refreshControl={
              <RefreshControl
                refreshing={ordersState.refreshing}
                onRefresh={() => fetchOpenOrders(0, 'refresh')}
                tintColor={theme.primary}
              />
            }
            ListEmptyComponent={
              ordersState.loading ? (
                <View style={styles.footerLoader}>
                  <ActivityIndicator color={theme.primary} />
                </View>
              ) : (
                <EmptyState
                  title={t('cashier.empty_pending_title')}
                  description={t('cashier.empty_pending_desc')}
                  actionLabel={t('guest.reload')}
                  onAction={() => fetchOpenOrders(0, 'refresh')}
                />
              )
            }
            ListFooterComponent={
              ordersState.loadingMore ? (
                <View style={styles.footerLoader}>
                  <ActivityIndicator color={theme.primary} />
                </View>
              ) : null
            }
          />
        ) : (
          <FlashList
            data={paymentsState.items}
            numColumns={numColumns}
            key={`history-${numColumns}`}
            keyExtractor={paymentKeyExtractor}
            renderItem={renderPaymentItem}
            getItemType={getPaymentItemType}
            maintainVisibleContentPosition={FLASHLIST_STABLE_CONFIG}
            drawDistance={600}
            scrollEventThrottle={8}
            contentContainerStyle={styles.listContent}
            onEndReached={handleLoadMorePayments}
            onEndReachedThreshold={0.35}
            refreshControl={
              <RefreshControl
                refreshing={paymentsState.refreshing}
                onRefresh={() => fetchPayments(0, 'refresh')}
                tintColor={theme.primary}
              />
            }
            ListEmptyComponent={
              paymentsState.loading ? (
                <View style={styles.footerLoader}>
                  <ActivityIndicator color={theme.primary} />
                </View>
              ) : (
                <EmptyState
                  title={t('cashier.empty_history_title')}
                  description={t('cashier.empty_history_desc')}
                  actionLabel={t('guest.reload')}
                  onAction={() => fetchPayments(0, 'refresh')}
                />
              )
            }
            ListFooterComponent={
              paymentsState.loadingMore ? (
                <View style={styles.footerLoader}>
                  <ActivityIndicator color={theme.primary} />
                </View>
              ) : null
            }
          />
        )}

        <AppBottomSheet
          visible={Boolean(checkoutOrder)}
          onClose={closeCheckoutSheet}
          title={t('cashier.checkout_sheet_title')}
          subtitle={checkoutOrder?.orderCode}
          snapPoints={CHECKOUT_SNAP_POINTS}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.sheetContent}>
            <AppText variant="label" color="secondary">
              {t('cashier.payment_method_label')}
            </AppText>
            <View style={styles.methodRow}>
              {PAYMENT_METHODS.map(item => (
                <AppTag
                  key={item.value}
                  label={t(item.labelKey)}
                  tone="primary"
                  variant="soft"
                  selected={selectedMethod === item.value}
                  onPress={() => setSelectedMethod(item.value)}
                />
              ))}
            </View>

            <View style={styles.inputRow}>
              <AppTextInput
                label={t('cashier.vat_label')}
                value={vatInput}
                onChangeText={setVatInput}
                keyboardType="numeric"
                containerStyle={styles.halfInput}
              />
              <AppTextInput
                label={t('cashier.discount_label')}
                value={discountInput}
                onChangeText={setDiscountInput}
                keyboardType="numeric"
                containerStyle={styles.halfInput}
              />
            </View>

            <View style={styles.summaryBox}>
              <View style={styles.rowBetween}>
                <AppText variant="bodySm" color="secondary">
                  {t('guest.subtotal_label')}
                </AppText>
                <AppText variant="bodySm" weight="semibold">
                  {formatCurrency(checkoutPreview.subtotal)}
                </AppText>
              </View>
              <View style={styles.rowBetween}>
                <AppText variant="bodySm" color="secondary">
                  VAT ({checkoutPreview.vatPct}%)
                </AppText>
                <AppText variant="bodySm" weight="semibold">
                  {formatCurrency(checkoutPreview.vatAmount)}
                </AppText>
              </View>
              <View style={styles.rowBetween}>
                <AppText variant="bodySm" color="secondary">
                  {t('cashier.discount_label')}
                </AppText>
                <AppText variant="bodySm" weight="semibold">
                  -{formatCurrency(checkoutPreview.discount)}
                </AppText>
              </View>
              <View style={styles.rowBetween}>
                <AppText variant="body" weight="bold">
                  {t('cashier.final_amount')}
                </AppText>
                <AppText variant="h2" color="primary">
                  {formatCurrency(checkoutPreview.finalAmount)}
                </AppText>
              </View>
            </View>

            {selectedMethod === 'BANK_TRANSFER' && checkoutOrder ? (
              <VietQrPreviewBox
                qrData={vietQrData}
                loading={isQrLoading}
                error={qrError}
                onRetry={() =>
                  loadCheckoutQr(checkoutOrder.id, checkoutPreview.vatPct, checkoutPreview.discount)
                }
              />
            ) : null}

            <AppButton title={t('cashier.confirm_checkout')} onPress={handleConfirmCheckout} />
          </ScrollView>
        </AppBottomSheet>
      </View>
    </AppScreen>
  );
};

export default memo(CashierScreen);
