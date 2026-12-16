import React, { memo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppText from '@/components/ui/appText/AppText';
import AppTag from '@/components/ui/appTag/AppTag';
import AppSwitch from '@/components/ui/appSwitch/AppSwitch';
import DishThumbnail from '@/features/guest/components/DishThumbnail';
import { formatCurrency } from '@/utils/formatters';
import type { MenuItemResponse } from '@/api/types';
import { createMenuManageStyles } from '../../screens/MenuManagementScreen.styles';

interface MenuManageItemRowProps {
  item: MenuItemResponse;
  isUpdatingStatus: boolean;
  canManageCrud: boolean;
  onToggleStatus: (item: MenuItemResponse) => void;
  onEdit: (item: MenuItemResponse) => void;
  onDelete: (item: MenuItemResponse) => void;
  styles: ReturnType<typeof createMenuManageStyles>;
}

const MenuManageItemRow: React.FC<MenuManageItemRowProps> = ({
  item,
  isUpdatingStatus,
  canManageCrud,
  onToggleStatus,
  onEdit,
  onDelete,
  styles,
}) => {
  const { t } = useTranslation();
  const isAvailable = item.status === 'AVAILABLE';

  return (
    <View style={styles.cardWrapper}>
      <View style={[styles.card, !isAvailable && styles.cardSoldOut]}>
        <View style={styles.itemTopRow}>
          <DishThumbnail
            imageUrl={item.imageUrl}
            fallbackLabel={item.name}
            compact
            style={styles.thumb}
          />
          <View style={styles.itemInfo}>
            <AppText variant="subtitle" weight="bold" numberOfLines={1}>
              {item.name}
            </AppText>
            <AppText variant="caption" color="secondary" numberOfLines={1}>
              {item.code} • {item.categoryName}
            </AppText>
            <View style={styles.itemMetaRow}>
              <AppText variant="body" weight="bold" color="primary">
                {formatCurrency(item.price)}
              </AppText>
              <AppTag
                label={
                  isAvailable ? t('menu_manage.in_stock_short') : t('menu_manage.out_stock_short')
                }
                tone={isAvailable ? 'success' : 'error'}
                variant="soft"
                size="sm"
              />
            </View>
          </View>

          <View style={styles.statusToggleWrap}>
            <AppSwitch
              size="sm"
              value={isAvailable}
              disabled={isUpdatingStatus}
              onValueChange={() => onToggleStatus(item)}
            />
            <AppText variant="caption" color="secondary">
              {isUpdatingStatus
                ? '...'
                : isAvailable
                ? t('menu_manage.in_stock_short')
                : t('menu_manage.out_stock_short')}
            </AppText>
          </View>
        </View>

        {canManageCrud ? (
          <View style={styles.cardActionsRow}>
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
  );
};

export default memo(MenuManageItemRow);
