import React, { memo } from 'react';
import { View } from 'react-native';
import AppText from '@/components/ui/appText/AppText';
import AppTag from '@/components/ui/appTag/AppTag';
import DishThumbnail from '../DishThumbnail';
import { formatCurrency } from '@/utils/formatters';
import type { KitchenItemStatus, OrderItemResponse } from '@/api/types';
import { createTableDetailStyles } from '../../screens/TableDetailScreen.styles';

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

export interface TableOrderItemRowProps {
  item: OrderItemResponse;
  isLandscapeGrid: boolean;
  isUpdating: boolean;
  canKitchenCook: boolean;
  canServeDish: boolean;
  cookLabel: string;
  readyLabel: string;
  serveLabel: string;
  cancelItemLabel?: string;
  canCancelItem?: boolean;
  notePrefix: (note: string) => string;
  onTransition: (item: OrderItemResponse, nextStatus: KitchenItemStatus) => void;
  onCancelItem?: (item: OrderItemResponse) => void;
  styles: ReturnType<typeof createTableDetailStyles>;
}

const TableOrderItemRow: React.FC<TableOrderItemRowProps> = ({
  item,
  isLandscapeGrid,
  isUpdating,
  canKitchenCook,
  canServeDish,
  cookLabel,
  readyLabel,
  serveLabel,
  cancelItemLabel,
  canCancelItem = false,
  notePrefix,
  onTransition,
  onCancelItem,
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

        {nextAction || (canCancelItem && onCancelItem && cancelItemLabel) ? (
          <View style={styles.itemCompactActionBar}>
            {canCancelItem && onCancelItem && cancelItemLabel ? (
              <AppTag
                label={isUpdating ? '...' : cancelItemLabel}
                tone="error"
                variant="soft"
                size="md"
                onPress={isUpdating ? undefined : () => onCancelItem(item)}
              />
            ) : null}
            {nextAction ? (
              <AppTag
                label={isUpdating ? '...' : nextAction.label}
                tone={nextAction.tone}
                variant="solid"
                size="md"
                onPress={isUpdating ? undefined : () => onTransition(item, nextAction.status)}
              />
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
};

export default memo(TableOrderItemRow);
