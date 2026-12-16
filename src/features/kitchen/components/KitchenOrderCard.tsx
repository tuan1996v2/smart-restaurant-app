import React, { memo, useMemo } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppText from '@/components/ui/appText/AppText';
import AppPress from '@/components/ui/appPress/AppPress';
import AppTag from '@/components/ui/appTag/AppTag';
import AppButton from '@/components/ui/appButton/AppButton';
import { ThemeTokens } from '@/theme/Colors';
import { useThemeStore } from '@/store/useThemeStore';
import { formatDate } from '@/utils/formatters';
import type { KitchenItemStatus, OrderItemResponse, OrderResponse } from '@/api/types';
import {
  canActForNextStatus,
  getKitchenTone,
  getStatusPriorityTier,
  KITCHEN_STATUS_ORDER,
  NEXT_STATUS,
} from '../utils/kitchenSorting';
import { createKitchenStyles } from '../screens/KitchenScreen.styles';

interface KitchenOrderCardProps {
  order: OrderResponse;
  detail?: OrderResponse;
  isExpanded: boolean;
  isLoadingDetail: boolean;
  updatingItemId: number | null;
  canKitchenCook: boolean;
  canServeDish: boolean;
  statusLabels: Record<KitchenItemStatus, string>;
  actionLabels: Record<Exclude<KitchenItemStatus, 'PENDING'>, string>;
  onToggleExpand: (orderId: number) => void;
  onTransitionItem: (itemId: number, currentStatus: KitchenItemStatus, orderId: number) => void;
  styles: ReturnType<typeof createKitchenStyles>;
}

const KitchenOrderCard: React.FC<KitchenOrderCardProps> = ({
  order,
  detail,
  isExpanded,
  isLoadingDetail,
  updatingItemId,
  canKitchenCook,
  canServeDish,
  statusLabels,
  actionLabels,
  onToggleExpand,
  onTransitionItem,
  styles,
}) => {
  const { t } = useTranslation();
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];

  const displayOrder = detail ?? order;
  const { sortedItems, actionableCount, unservedCount, hasItems } = useMemo(() => {
    const rawItems: OrderItemResponse[] = displayOrder.items ?? [];
    const sorted = [...rawItems].sort((a, b) => {
      const tierDiff =
        getStatusPriorityTier(a.kitchenStatus, canKitchenCook, canServeDish) -
        getStatusPriorityTier(b.kitchenStatus, canKitchenCook, canServeDish);
      if (tierDiff !== 0) return tierDiff;
      const statusDiff =
        KITCHEN_STATUS_ORDER[a.kitchenStatus ?? 'PENDING'] -
        KITCHEN_STATUS_ORDER[b.kitchenStatus ?? 'PENDING'];
      if (statusDiff !== 0) return statusDiff;
      return a.id - b.id;
    });

    let actionable = 0;
    let unserved = 0;
    for (const entry of sorted) {
      if (entry.kitchenStatus !== 'SERVED') unserved += 1;
      if (getStatusPriorityTier(entry.kitchenStatus, canKitchenCook, canServeDish) === 0) {
        actionable += 1;
      }
    }

    return {
      sortedItems: sorted,
      actionableCount: actionable,
      unservedCount: unserved,
      hasItems: rawItems.length > 0,
    };
  }, [canKitchenCook, canServeDish, displayOrder.items]);

  const isOrderDoneForUser = Boolean(detail) && actionableCount === 0;

  return (
    <View style={styles.cardWrapper}>
      <View style={[styles.orderCard, isOrderDoneForUser && styles.cardDone]}>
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
          <View style={styles.orderHeaderBadges}>
            {detail && hasItems ? (
              actionableCount > 0 ? (
                <AppTag
                  label={t('kitchen.actionable_count', { count: actionableCount })}
                  tone="warning"
                  variant="soft"
                  size="sm"
                />
              ) : unservedCount === 0 ? (
                <AppTag
                  label={t('kitchen.all_served_badge')}
                  tone="success"
                  variant="soft"
                  size="sm"
                />
              ) : (
                <AppTag
                  label={t('kitchen.no_action_needed_badge')}
                  tone="neutral"
                  variant="soft"
                  size="sm"
                />
              )
            ) : null}
            <AppTag
              label={isExpanded ? t('kitchen.collapse') : t('kitchen.view_items')}
              tone="primary"
              variant="soft"
              size="sm"
            />
          </View>
        </AppPress>

        {isExpanded ? (
          <View style={styles.itemsContainer}>
            {isLoadingDetail ? (
              <ActivityIndicator />
            ) : sortedItems.length === 0 ? (
              <AppText variant="bodySm" color="secondary">
                {t('kitchen.no_items')}
              </AppText>
            ) : (
              sortedItems.map(entry => {
                const currentStatus = entry.kitchenStatus ?? 'PENDING';
                const nextStatus = NEXT_STATUS[currentStatus];
                const canAct = canActForNextStatus(nextStatus, canKitchenCook, canServeDish);
                const isServed = currentStatus === 'SERVED';
                return (
                  <View
                    key={entry.id}
                    style={[styles.itemRow, (isServed || !canAct) && styles.itemRowDone]}>
                    <View style={styles.itemTop}>
                      <View style={styles.itemInfo}>
                        <AppText variant="body" weight="semibold">
                          {entry.itemName} x{entry.quantity}
                        </AppText>
                        {entry.note ? (
                          <AppText variant="caption" color="secondary">
                            {t('guest.note_prefix', { note: entry.note })}
                          </AppText>
                        ) : null}
                      </View>
                      <AppTag
                        label={entry.kitchenStatusLabel ?? statusLabels[currentStatus]}
                        tone={getKitchenTone(currentStatus)}
                        variant="soft"
                        size="sm"
                      />
                    </View>
                    {canAct && nextStatus ? (
                      <AppButton
                        title={actionLabels[nextStatus as Exclude<KitchenItemStatus, 'PENDING'>]}
                        size="sm"
                        color={
                          nextStatus === 'SERVED'
                            ? theme.success
                            : nextStatus === 'READY'
                            ? theme.info
                            : theme.primary
                        }
                        loading={updatingItemId === entry.id}
                        disabled={updatingItemId === entry.id}
                        onPress={() => onTransitionItem(entry.id, currentStatus, order.id)}
                      />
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
};

export default memo(KitchenOrderCard);
