import React, { memo } from 'react';
import { View } from 'react-native';
import AppText from '@/components/ui/appText/AppText';
import AppTag from '@/components/ui/appTag/AppTag';
import DishThumbnail from '../DishThumbnail';
import { formatCurrency } from '@/utils/formatters';
import type { KitchenItemStatus, OrderItemResponse } from '@/api/types';
import { createOrderDetailStyles } from '../../screens/OrderDetailScreen.styles';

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

export interface OrderDetailItemCardProps {
  item: OrderItemResponse;
  index: number;
  isLandscapeGrid: boolean;
  isTablet: boolean;
  canCancelItem?: boolean;
  isCancelling?: boolean;
  cancelLabel?: string;
  notePrefix: (note: string) => string;
  onCancelItem?: (item: OrderItemResponse) => void;
  styles: ReturnType<typeof createOrderDetailStyles>;
}

const OrderDetailItemCard: React.FC<OrderDetailItemCardProps> = ({
  item,
  index,
  isLandscapeGrid,
  isTablet,
  canCancelItem = false,
  isCancelling = false,
  cancelLabel,
  notePrefix,
  onCancelItem,
  styles,
}) => {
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
            <View style={styles.itemStatusRow}>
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
              {canCancelItem && onCancelItem && cancelLabel ? (
                <AppTag
                  label={isCancelling ? '...' : cancelLabel}
                  tone="error"
                  variant="soft"
                  size="sm"
                  onPress={isCancelling ? undefined : () => onCancelItem(item)}
                />
              ) : null}
            </View>
          </View>
        </View>
      </View>
    </View>
  );
};

export default memo(OrderDetailItemCard);
