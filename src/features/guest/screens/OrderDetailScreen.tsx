import React, { memo, useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import type { StaticScreenProps } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import { toast } from '@/components/ui/alert/useAlertStore';
import { useStyles } from '@/theme/useStyles';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { normalizeApiError } from '@/api/apiClient';
import type { OrderResponse } from '@/api/types';
import NavigationService from '@/navigation/NavigationService';
import { guestApi } from '../api/guestApi';
import { useGuestOrderStore } from '../store/useGuestOrderStore';
import { createOrderDetailStyles } from './OrderDetailScreen.styles';

type Props = StaticScreenProps<{
  orderId: number;
}>;

const OrderDetailScreen: React.FC<Props> = ({ route }) => {
  const { orderId } = route.params;
  const { t } = useTranslation();
  const styles = useStyles(createOrderDetailStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];

  const resetGuestSession = useGuestOrderStore(state => state.resetGuestSession);

  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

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
          resetGuestSession();
        }
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [orderId, resetGuestSession],
  );

  useEffect(() => {
    loadOrder(false);
  }, [loadOrder]);

  const handleOrderMore = useCallback(() => {
    NavigationService.navigate('MenuScreen');
  }, []);

  const handleBackHome = useCallback(() => {
    NavigationService.navigate('HomeScreen');
  }, []);

  const statusTone =
    order?.status === 'OPEN' ? 'warning' : order?.status === 'PAID' ? 'success' : 'error';

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader
          title={t('guest.order_detail_title')}
          subtitle={order?.orderCode ?? `#${orderId}`}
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
        ) : (
          <>
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={() => loadOrder(true)}
                  tintColor={theme.primary}
                />
              }
              showsVerticalScrollIndicator={false}>
              <View style={styles.summaryCard}>
                <View style={styles.rowBetween}>
                  <AppText variant="h3">{order.orderCode}</AppText>
                  <AppTag label={order.statusLabel} tone={statusTone} variant="soft" size="sm" />
                </View>

                <View style={styles.rowBetween}>
                  <AppText variant="bodySm" color="secondary">
                    {t('guest.table_label')}
                  </AppText>
                  <AppText variant="bodySm" weight="semibold">
                    {order.tableName || `#${order.tableId}`}
                  </AppText>
                </View>

                {order.createdAt ? (
                  <View style={styles.rowBetween}>
                    <AppText variant="bodySm" color="secondary">
                      {t('guest.created_at')}
                    </AppText>
                    <AppText variant="bodySm" weight="semibold">
                      {formatDate(order.createdAt, 'DD/MM/YYYY HH:mm')}
                    </AppText>
                  </View>
                ) : null}

                <View style={styles.divider} />

                <View style={styles.rowBetween}>
                  <AppText variant="body" weight="semibold">
                    {t('guest.total_amount')}
                  </AppText>
                  <AppText variant="h2" color="primary">
                    {formatCurrency(order.totalAmount)}
                  </AppText>
                </View>
              </View>

              <AppText variant="h3" style={styles.sectionTitle}>
                {t('guest.ordered_items_title', { count: order.items.length })}
              </AppText>

              {order.items.map(item => (
                <View key={item.id} style={styles.itemCard}>
                  <View style={styles.rowBetween}>
                    <AppText variant="body" weight="semibold">
                      {item.itemName}
                    </AppText>
                    <AppText variant="body" weight="bold" color="primary">
                      {formatCurrency(item.lineTotal)}
                    </AppText>
                  </View>
                  <View style={styles.rowBetween}>
                    <AppText variant="caption" color="secondary">
                      {formatCurrency(item.unitPrice)} x {item.quantity}
                    </AppText>
                    {item.kitchenStatusLabel ? (
                      <AppTag
                        label={item.kitchenStatusLabel}
                        tone="primary"
                        variant="soft"
                        size="sm"
                      />
                    ) : null}
                  </View>
                  {item.note ? (
                    <AppText variant="caption" color="secondary">
                      {t('guest.note_prefix', { note: item.note })}
                    </AppText>
                  ) : null}
                </View>
              ))}
            </ScrollView>

            <View style={styles.footerBar}>
              {order.status === 'OPEN' ? (
                <AppButton
                  title={t('guest.add_more_items')}
                  onPress={handleOrderMore}
                  style={styles.footerBtn}
                />
              ) : null}
              <AppButton
                title={t('guest.back_home')}
                color={theme.info}
                onPress={handleBackHome}
                style={styles.footerBtn}
              />
            </View>
          </>
        )}
      </View>
    </AppScreen>
  );
};

export default memo(OrderDetailScreen);
