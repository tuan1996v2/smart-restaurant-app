import React, { memo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppText from '@/components/ui/appText/AppText';
import AppTag from '@/components/ui/appTag/AppTag';
import AppButton from '@/components/ui/appButton/AppButton';
import { ThemeTokens } from '@/theme/Colors';
import { useThemeStore } from '@/store/useThemeStore';
import { formatDate } from '@/utils/formatters';
import type { KitchenItemStatus, KitchenQueueItemResponse } from '@/api/types';
import { canActForNextStatus, getKitchenTone, NEXT_STATUS } from '../utils/kitchenSorting';
import { createKitchenStyles } from '../screens/KitchenScreen.styles';

interface KitchenQueueCardProps {
  item: KitchenQueueItemResponse;
  isUpdating: boolean;
  canKitchenCook: boolean;
  canServeDish: boolean;
  isTablet: boolean;
  statusLabels: Record<KitchenItemStatus, string>;
  actionLabels: Record<Exclude<KitchenItemStatus, 'PENDING'>, string>;
  formatWaitLabel: (minutes: number) => string;
  onTransition: (itemId: number, currentStatus: KitchenItemStatus) => void;
  styles: ReturnType<typeof createKitchenStyles>;
}

const KitchenQueueCard: React.FC<KitchenQueueCardProps> = ({
  item,
  isUpdating,
  canKitchenCook,
  canServeDish,
  isTablet,
  statusLabels,
  actionLabels,
  formatWaitLabel,
  onTransition,
  styles,
}) => {
  const { t } = useTranslation();
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];

  const nextStatus = NEXT_STATUS[item.kitchenStatus];
  const canAct = canActForNextStatus(nextStatus, canKitchenCook, canServeDish);
  const isUrgent = item.waitMinutes >= 15;

  return (
    <View style={styles.cardWrapper}>
      <View
        style={[
          styles.orderCard,
          isUrgent && canAct && styles.urgentCard,
          !canAct && styles.cardDone,
        ]}>
        <View style={styles.orderHeader}>
          <View style={styles.orderTitleWrap}>
            <AppText variant={isTablet ? 'h2' : 'h3'} weight="bold">
              {item.itemName} x{item.quantity}
            </AppText>
            <AppText variant="bodySm" color="secondary">
              {item.tableName ||
                (item.tableId ? t('kitchen.table_fallback', { id: item.tableId }) : '-')}{' '}
              • {item.orderCode}
            </AppText>
          </View>
          <AppTag
            label={formatWaitLabel(item.waitMinutes)}
            tone={isUrgent ? 'error' : item.waitMinutes >= 8 ? 'warning' : 'neutral'}
            variant="soft"
            size="sm"
          />
        </View>

        <View style={styles.queueMetaRow}>
          <AppTag
            label={item.kitchenStatusLabel || statusLabels[item.kitchenStatus]}
            tone={getKitchenTone(item.kitchenStatus)}
            variant="soft"
            size="sm"
          />
          {item.orderedAt ? (
            <AppText variant="caption" color="secondary">
              {formatDate(item.orderedAt, 'DD/MM/YYYY HH:mm')}
            </AppText>
          ) : null}
        </View>

        {item.note ? (
          <AppText variant="bodySm" color="warning" weight="semibold">
            {t('guest.note_prefix', { note: item.note })}
          </AppText>
        ) : null}

        {canAct && nextStatus ? (
          <AppButton
            title={actionLabels[nextStatus as Exclude<KitchenItemStatus, 'PENDING'>]}
            size={isTablet ? 'md' : 'sm'}
            color={
              nextStatus === 'SERVED'
                ? theme.success
                : nextStatus === 'READY'
                ? theme.info
                : theme.primary
            }
            loading={isUpdating}
            disabled={isUpdating}
            onPress={() => onTransition(item.id, item.kitchenStatus)}
          />
        ) : null}
      </View>
    </View>
  );
};

export default memo(KitchenQueueCard);
