import React, { memo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppText from '@/components/ui/appText/AppText';
import AppTag from '@/components/ui/appTag/AppTag';
import { formatCurrency, formatDate } from '@/utils/formatters';
import type { OrderResponse } from '@/api/types';
import { createOrderDetailStyles } from '../../screens/OrderDetailScreen.styles';

interface OrderSummaryCardProps {
  order: OrderResponse;
  isTablet: boolean;
  isTabletLandscape: boolean;
  styles: ReturnType<typeof createOrderDetailStyles>;
}

const OrderSummaryCard: React.FC<OrderSummaryCardProps> = ({
  order,
  isTablet,
  isTabletLandscape,
  styles,
}) => {
  const { t } = useTranslation();
  const statusTone =
    order.status === 'OPEN' ? 'warning' : order.status === 'PAID' ? 'success' : 'error';

  return (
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
  );
};

export default memo(OrderSummaryCard);
