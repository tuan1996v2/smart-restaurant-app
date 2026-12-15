import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import AppTextInput from '@/components/ui/appTextInput/AppTextInput';
import AppBottomSheet from '@/components/ui/bottomSheet/AppBottomSheet';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import { toast } from '@/components/ui/alert/useAlertStore';
import { GlobalLoading } from '@/store/useLoadingStore';
import { useStyles } from '@/theme/useStyles';
import { useResponsive } from '@/theme/Responsive';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { normalizeApiError } from '@/api/apiClient';
import type { OrderResponse, PaymentMethod, PaymentResponse } from '@/api/types';
import NavigationService from '@/navigation/NavigationService';
import { cashierApi } from '../api/cashierApi';
import { createCashierStyles } from './CashierScreen.styles';

type CashierTab = 'pending' | 'history';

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

  // Pending Orders state
  const [openOrders, setOpenOrders] = useState<OrderResponse[]>([]);
  const [ordersPage, setOrdersPage] = useState(0);
  const [ordersLast, setOrdersLast] = useState(false);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersRefreshing, setOrdersRefreshing] = useState(false);
  const [ordersLoadingMore, setOrdersLoadingMore] = useState(false);

  // Payment History state
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [methodFilter, setMethodFilter] = useState<PaymentMethod | undefined>(undefined);
  const [paymentsPage, setPaymentsPage] = useState(0);
  const [paymentsLast, setPaymentsLast] = useState(false);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [paymentsRefreshing, setPaymentsRefreshing] = useState(false);
  const [paymentsLoadingMore, setPaymentsLoadingMore] = useState(false);

  // Checkout BottomSheet state
  const [checkoutOrder, setCheckoutOrder] = useState<OrderResponse | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('CASH');
  const [vatInput, setVatInput] = useState('8');
  const [discountInput, setDiscountInput] = useState('0');

  const fetchOpenOrders = useCallback(
    async (nextPage: number, modeType: 'initial' | 'refresh' | 'more') => {
      if (modeType === 'initial') setOrdersLoading(true);
      if (modeType === 'refresh') setOrdersRefreshing(true);
      if (modeType === 'more') setOrdersLoadingMore(true);

      try {
        const res = await cashierApi.getOpenOrders(nextPage, PAGE_SIZE);
        setOpenOrders(prev => (nextPage === 0 ? res.content : [...prev, ...res.content]));
        setOrdersPage(res.page);
        setOrdersLast(res.last);
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        setOrdersLoading(false);
        setOrdersRefreshing(false);
        setOrdersLoadingMore(false);
      }
    },
    [],
  );

  const fetchPayments = useCallback(
    async (nextPage: number, modeType: 'initial' | 'refresh' | 'more') => {
      if (modeType === 'initial') setPaymentsLoading(true);
      if (modeType === 'refresh') setPaymentsRefreshing(true);
      if (modeType === 'more') setPaymentsLoadingMore(true);

      try {
        const res = await cashierApi.searchPayments({
          method: methodFilter,
          page: nextPage,
          size: PAGE_SIZE,
        });
        setPayments(prev => (nextPage === 0 ? res.content : [...prev, ...res.content]));
        setPaymentsPage(res.page);
        setPaymentsLast(res.last);
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        setPaymentsLoading(false);
        setPaymentsRefreshing(false);
        setPaymentsLoadingMore(false);
      }
    },
    [methodFilter],
  );

  useEffect(() => {
    if (activeTab === 'pending') {
      fetchOpenOrders(0, 'initial');
    } else {
      fetchPayments(0, 'initial');
    }
  }, [activeTab, fetchOpenOrders, fetchPayments]);

  const checkoutPreview = useMemo(() => {
    const subtotal = checkoutOrder?.totalAmount ?? 0;
    const vatPct = Math.max(0, Number.parseFloat(vatInput) || 0);
    const discount = Math.max(0, Number.parseFloat(discountInput) || 0);
    const vatAmount = Math.round((subtotal * vatPct) / 100);
    const finalAmount = Math.max(0, subtotal + vatAmount - discount);
    return { subtotal, vatPct, vatAmount, discount, finalAmount };
  }, [checkoutOrder?.totalAmount, discountInput, vatInput]);

  const openCheckoutSheet = useCallback((order: OrderResponse) => {
    setCheckoutOrder(order);
    setSelectedMethod('CASH');
    setVatInput('8');
    setDiscountInput('0');
  }, []);

  const closeCheckoutSheet = useCallback(() => {
    setCheckoutOrder(null);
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
      fetchOpenOrders(0, 'refresh');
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
              onPress={() => NavigationService.navigate('OrderDetailScreen', { orderId: item.id })}
              style={styles.actionBtn}
            />
            <AppButton
              title={t('cashier.checkout_button')}
              size="sm"
              onPress={() => openCheckoutSheet(item)}
              style={styles.actionBtn}
            />
          </View>
        </View>
      </View>
    ),
    [openCheckoutSheet, styles, t, theme.info],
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
            data={openOrders}
            numColumns={numColumns}
            key={`pending-${numColumns}`}
            keyExtractor={orderKeyExtractor}
            renderItem={renderOrderItem}
            drawDistance={600}
            scrollEventThrottle={8}
            contentContainerStyle={styles.listContent}
            onEndReached={() => {
              if (!ordersLoading && !ordersRefreshing && !ordersLoadingMore && !ordersLast) {
                fetchOpenOrders(ordersPage + 1, 'more');
              }
            }}
            onEndReachedThreshold={0.35}
            refreshControl={
              <RefreshControl
                refreshing={ordersRefreshing}
                onRefresh={() => fetchOpenOrders(0, 'refresh')}
                tintColor={theme.primary}
              />
            }
            ListEmptyComponent={
              ordersLoading ? (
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
              ordersLoadingMore ? (
                <View style={styles.footerLoader}>
                  <ActivityIndicator color={theme.primary} />
                </View>
              ) : null
            }
          />
        ) : (
          <FlashList
            data={payments}
            numColumns={numColumns}
            key={`history-${numColumns}`}
            keyExtractor={paymentKeyExtractor}
            renderItem={renderPaymentItem}
            drawDistance={600}
            scrollEventThrottle={8}
            contentContainerStyle={styles.listContent}
            onEndReached={() => {
              if (
                !paymentsLoading &&
                !paymentsRefreshing &&
                !paymentsLoadingMore &&
                !paymentsLast
              ) {
                fetchPayments(paymentsPage + 1, 'more');
              }
            }}
            onEndReachedThreshold={0.35}
            refreshControl={
              <RefreshControl
                refreshing={paymentsRefreshing}
                onRefresh={() => fetchPayments(0, 'refresh')}
                tintColor={theme.primary}
              />
            }
            ListEmptyComponent={
              paymentsLoading ? (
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
              paymentsLoadingMore ? (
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
          snapPoints={[0.72, 0.9]}>
          <View style={styles.sheetContent}>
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

            <AppButton title={t('cashier.confirm_checkout')} onPress={handleConfirmCheckout} />
          </View>
        </AppBottomSheet>
      </View>
    </AppScreen>
  );
};

export default memo(CashierScreen);
