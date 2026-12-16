import React, { memo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppText from '@/components/ui/appText/AppText';
import AppPress from '@/components/ui/appPress/AppPress';
import AppTag from '@/components/ui/appTag/AppTag';
import AppInputSearch from '@/components/ui/appTextInput/AppInputSearch';
import { createOrderDetailStyles } from '../../screens/OrderDetailScreen.styles';

export type OrderItemFilter = 'ALL' | 'UNSERVED' | 'SERVED';

interface OrderFilterHeaderProps {
  totalItemsCount: number;
  servedQty: number;
  totalQty: number;
  totalEntries: number;
  unservedCount: number;
  servedCount: number;
  itemFilter: OrderItemFilter;
  itemKeyword: string;
  isTablet: boolean;
  isTabletLandscape: boolean;
  onChangeFilter: (filter: OrderItemFilter) => void;
  onChangeKeyword: (text: string) => void;
  styles: ReturnType<typeof createOrderDetailStyles>;
}

const OrderFilterHeader: React.FC<OrderFilterHeaderProps> = ({
  totalItemsCount,
  servedQty,
  totalQty,
  totalEntries,
  unservedCount,
  servedCount,
  itemFilter,
  itemKeyword,
  isTablet,
  isTabletLandscape,
  onChangeFilter,
  onChangeKeyword,
  styles,
}) => {
  const { t } = useTranslation();
  const hasSearch = totalItemsCount >= 6;
  const isSegmentedExpanded = !(isTabletLandscape && hasSearch);

  const filterBar = (
    <View style={styles.filterSegmentedBar}>
      {(
        [
          {
            key: 'ALL',
            label: t('table_detail.items_filter_all', { count: totalEntries }),
            activeColor: 'primary',
          },
          {
            key: 'UNSERVED',
            label: t('table_detail.items_filter_unserved', { count: unservedCount }),
            activeColor: 'warning',
          },
          {
            key: 'SERVED',
            label: t('table_detail.items_filter_served', { count: servedCount }),
            activeColor: 'success',
          },
        ] as const
      ).map(tab => {
        const selected = itemFilter === tab.key;
        return (
          <AppPress
            key={tab.key}
            disableAnimation
            onPress={() => onChangeFilter(tab.key)}
            style={[
              styles.filterSegmentBtn,
              isSegmentedExpanded && styles.filterSegmentBtnFlex,
              selected && styles.filterSegmentBtnActive,
            ]}>
            <AppText
              variant="caption"
              weight={selected ? 'bold' : 'semibold'}
              color={selected ? tab.activeColor : 'secondary'}
              numberOfLines={1}>
              {tab.label}
            </AppText>
          </AppPress>
        );
      })}
    </View>
  );

  return (
    <View style={styles.itemsHeaderCard}>
      <View style={styles.rowBetween}>
        <AppText variant={isTablet ? 'h3' : 'subtitle'} weight="bold">
          {t('guest.ordered_items_title', { count: totalItemsCount })}
        </AppText>
        <AppTag
          label={t('table_detail.served_summary', { served: servedQty, total: totalQty })}
          tone={servedQty === totalQty ? 'success' : 'warning'}
          variant="soft"
          size="sm"
        />
      </View>

      {isTabletLandscape && hasSearch ? (
        <View style={styles.itemsFilterRowLandscape}>
          <View style={styles.itemsSearchLandscapeWrap}>
            <AppInputSearch
              value={itemKeyword}
              onChangeText={onChangeKeyword}
              placeholder={t('table_detail.search_ordered_placeholder')}
            />
          </View>
          <View style={styles.itemsFilterChipsWrap}>{filterBar}</View>
        </View>
      ) : (
        <>
          {hasSearch ? (
            <AppInputSearch
              value={itemKeyword}
              onChangeText={onChangeKeyword}
              placeholder={t('table_detail.search_ordered_placeholder')}
            />
          ) : null}
          {totalItemsCount > 0 ? filterBar : null}
        </>
      )}
    </View>
  );
};

export default memo(OrderFilterHeader);
