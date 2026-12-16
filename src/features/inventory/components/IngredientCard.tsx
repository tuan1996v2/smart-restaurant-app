import React, { memo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppText from '@/components/ui/appText/AppText';
import AppTag from '@/components/ui/appTag/AppTag';
import { formatCurrency } from '@/utils/formatters';
import type { IngredientResponse } from '@/api/types';
import { createInventoryStyles } from '../screens/InventoryScreen.styles';

interface IngredientCardProps {
  item: IngredientResponse;
  canManageCrud: boolean;
  onAdjust: (item: IngredientResponse) => void;
  onEdit: (item: IngredientResponse) => void;
  onDelete: (item: IngredientResponse) => void;
  styles: ReturnType<typeof createInventoryStyles>;
}

const IngredientCard: React.FC<IngredientCardProps> = ({
  item,
  canManageCrud,
  onAdjust,
  onEdit,
  onDelete,
  styles,
}) => {
  const { t } = useTranslation();

  return (
    <View style={styles.cardWrapper}>
      <View style={[styles.card, item.lowStock && styles.cardLowStock]}>
        <View style={styles.rowBetween}>
          <View style={styles.titleWrap}>
            <AppText variant="h3" color={item.lowStock ? 'error' : undefined} numberOfLines={1}>
              {item.name}
            </AppText>
            <AppText variant="caption" color="secondary" numberOfLines={1}>
              {item.code} • {item.unit}
            </AppText>
          </View>
          <AppTag
            label={item.lowStock ? t('inventory.low_stock_badge') : t('inventory.ok_badge')}
            tone={item.lowStock ? 'error' : 'success'}
            variant="soft"
            size="sm"
          />
        </View>

        <View style={styles.statsGrid}>
          <View style={styles.statsCol}>
            <AppText variant="caption" color="secondary">
              {t('inventory.current_qty')}
            </AppText>
            <AppText variant="subtitle" weight="bold" color={item.lowStock ? 'error' : 'primary'}>
              {item.quantity} {item.unit}
            </AppText>
          </View>
          <View style={styles.statsCol}>
            <AppText variant="caption" color="secondary">
              {t('inventory.min_threshold')}
            </AppText>
            <AppText variant="subtitle" weight="semibold">
              {item.minThreshold} {item.unit}
            </AppText>
          </View>
          <View style={styles.statsCol}>
            <AppText variant="caption" color="secondary">
              {t('inventory.cost_price')}
            </AppText>
            <AppText variant="bodySm" weight="semibold" numberOfLines={1}>
              {formatCurrency(item.costPrice)}
            </AppText>
          </View>
        </View>

        <View style={styles.cardActionsRow}>
          <AppTag
            label={t('inventory.adjust_cta')}
            tone="primary"
            variant="solid"
            size="md"
            onPress={() => onAdjust(item)}
          />

          {canManageCrud ? (
            <View style={styles.crudBtnsRow}>
              <AppTag
                label={t('menu_manage.edit_item_short')}
                tone="primary"
                variant="soft"
                size="sm"
                onPress={() => onEdit(item)}
              />
              <AppTag
                label={t('common.delete')}
                tone="error"
                variant="soft"
                size="sm"
                onPress={() => onDelete(item)}
              />
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
};

export default memo(IngredientCard);
