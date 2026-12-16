import React, { memo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppText from '@/components/ui/appText/AppText';
import AppTag from '@/components/ui/appTag/AppTag';
import AppButton from '@/components/ui/appButton/AppButton';
import { ThemeTokens } from '@/theme/Colors';
import { useThemeStore } from '@/store/useThemeStore';
import { formatDate } from '@/utils/formatters';
import type { KitchenBatchResponse, KitchenItemStatus } from '@/api/types';
import { canActForNextStatus, getKitchenTone, NEXT_STATUS } from '../utils/kitchenSorting';
import { createKitchenStyles } from '../screens/KitchenScreen.styles';

interface KitchenBatchCardProps {
  item: KitchenBatchResponse;
  isUpdatingBatch: boolean;
  canKitchenCook: boolean;
  canServeDish: boolean;
  isTablet: boolean;
  statusLabels: Record<KitchenItemStatus, string>;
  actionLabels: Record<Exclude<KitchenItemStatus, 'PENDING'>, string>;
  formatWaitLabel: (minutes: number) => string;
  onBatchTransition: (batch: KitchenBatchResponse) => void;
  onSingleTransition: (itemId: number, currentStatus: KitchenItemStatus) => void;
  styles: ReturnType<typeof createKitchenStyles>;
}

const KitchenBatchCard: React.FC<KitchenBatchCardProps> = ({
  item,
  isUpdatingBatch,
  canKitchenCook,
  canServeDish,
  isTablet,
  statusLabels,
  actionLabels,
  formatWaitLabel,
  onBatchTransition,
  onSingleTransition,
  styles,
}) => {
  const { t } = useTranslation();
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];

  const nextStatus = NEXT_STATUS[item.kitchenStatus];
  const canBatchAct = canActForNextStatus(nextStatus, canKitchenCook, canServeDish);
  const isUrgent = item.maxWaitMinutes >= 15;

  return (
    <View style={styles.cardWrapper}>
      <View
        style={[
          styles.orderCard,
          isUrgent && canBatchAct && styles.urgentCard,
          !canBatchAct && styles.cardDone,
        ]}>
        <View style={styles.batchHeader}>
          <View style={styles.qtyHeroBadge}>
            <AppText variant="h2" weight="bold" color="inverted">
              x{item.totalQuantity}
            </AppText>
          </View>
          <View style={styles.orderTitleWrap}>
            <AppText variant={isTablet ? 'h2' : 'h3'} weight="bold" numberOfLines={2}>
              {item.itemName}
            </AppText>
            <AppText variant="caption" color="secondary">
              {t('kitchen.orders_count_meta', { count: item.orderCount })} •{' '}
              {formatWaitLabel(item.maxWaitMinutes)}
            </AppText>
          </View>
          <AppTag
            label={item.kitchenStatusLabel || statusLabels[item.kitchenStatus]}
            tone={getKitchenTone(item.kitchenStatus)}
            variant="soft"
            size="sm"
          />
        </View>

        <View style={styles.itemsContainer}>
          {item.items.map(entry => (
            <View key={entry.id} style={styles.batchSubRow}>
              <View style={styles.itemInfo}>
                <AppText variant="bodySm" weight="bold">
                  {entry.tableName ||
                    (entry.tableId ? t('kitchen.table_fallback', { id: entry.tableId }) : '-')}{' '}
                  • x{entry.quantity}
                </AppText>
                <AppText variant="caption" color="secondary">
                  {formatWaitLabel(entry.waitMinutes)}
                  {entry.orderedAt ? ` (${formatDate(entry.orderedAt, 'DD/MM/YYYY HH:mm')})` : ''}
                  {entry.note ? ` • ${entry.note}` : ''}
                </AppText>
              </View>
              {canBatchAct && nextStatus && item.items.length > 1 ? (
                <AppTag
                  label={actionLabels[nextStatus as Exclude<KitchenItemStatus, 'PENDING'>]}
                  tone={nextStatus === 'SERVED' ? 'success' : 'primary'}
                  variant="outline"
                  size="sm"
                  onPress={() => onSingleTransition(entry.id, entry.kitchenStatus)}
                />
              ) : null}
            </View>
          ))}
        </View>

        {canBatchAct && nextStatus ? (
          <AppButton
            title={t('kitchen.batch_action_label', {
              action: actionLabels[nextStatus as Exclude<KitchenItemStatus, 'PENDING'>],
              count: item.totalQuantity,
            })}
            size={isTablet ? 'lg' : 'md'}
            color={
              nextStatus === 'SERVED'
                ? theme.success
                : nextStatus === 'READY'
                ? theme.info
                : theme.primary
            }
            loading={isUpdatingBatch}
            disabled={isUpdatingBatch}
            onPress={() => onBatchTransition(item)}
          />
        ) : null}
      </View>
    </View>
  );
};

export default memo(KitchenBatchCard);
