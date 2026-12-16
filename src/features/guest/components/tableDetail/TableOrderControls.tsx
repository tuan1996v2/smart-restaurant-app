import React, { memo } from 'react';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppText from '@/components/ui/appText/AppText';
import AppTag from '@/components/ui/appTag/AppTag';
import AppInputSearch from '@/components/ui/appTextInput/AppInputSearch';
import { createTableDetailStyles } from '../../screens/TableDetailScreen.styles';

export type TableOrderItemFilter = 'ALL' | 'UNSERVED' | 'READY' | 'SERVED';

interface TableOrderControlsProps {
  itemsLength: number;
  servedQty: number;
  totalQty: number;
  remainingQty: number;
  totalEntries: number;
  unservedCount: number;
  readyCount: number;
  servedCount: number;
  readyIdsCount: number;
  canServeDish: boolean;
  isBatchServing: boolean;
  itemFilter: TableOrderItemFilter;
  itemKeyword: string;
  isTablet: boolean;
  onChangeFilter: (filter: TableOrderItemFilter) => void;
  onChangeKeyword: (text: string) => void;
  onServeAllReady: () => void;
  styles: ReturnType<typeof createTableDetailStyles>;
}

const TableOrderControls: React.FC<TableOrderControlsProps> = ({
  itemsLength,
  servedQty,
  totalQty,
  remainingQty,
  totalEntries,
  unservedCount,
  readyCount,
  servedCount,
  readyIdsCount,
  canServeDish,
  isBatchServing,
  itemFilter,
  itemKeyword,
  isTablet,
  onChangeFilter,
  onChangeKeyword,
  onServeAllReady,
  styles,
}) => {
  const { t } = useTranslation();

  return (
    <View style={styles.itemsHeaderSection}>
      <View style={styles.sectionHeaderRow}>
        <AppText variant={isTablet ? 'h2' : 'h3'}>
          {t('guest.ordered_items_title', { count: itemsLength })}
        </AppText>
        <View style={styles.headerBadgesGroup}>
          <AppTag
            label={t('table_detail.served_summary', { served: servedQty, total: totalQty })}
            tone={remainingQty === 0 ? 'success' : 'warning'}
            variant="soft"
            size="sm"
          />
          {canServeDish && readyIdsCount >= 2 ? (
            <AppTag
              label={
                isBatchServing
                  ? '...'
                  : t('table_detail.serve_all_ready_cta', { count: readyIdsCount })
              }
              tone="success"
              variant="solid"
              size="sm"
              onPress={isBatchServing ? undefined : onServeAllReady}
            />
          ) : null}
        </View>
      </View>

      {itemsLength > 0 ? (
        <AppInputSearch
          value={itemKeyword}
          onChangeText={onChangeKeyword}
          placeholder={t('table_detail.search_ordered_placeholder')}
        />
      ) : null}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.horizontalChipRow}>
        <AppTag
          label={t('table_detail.items_filter_all', { count: totalEntries })}
          size="sm"
          variant="soft"
          tone="primary"
          selected={itemFilter === 'ALL'}
          onPress={() => onChangeFilter('ALL')}
        />
        <AppTag
          label={t('table_detail.items_filter_unserved', { count: unservedCount })}
          size="sm"
          variant="soft"
          tone="warning"
          selected={itemFilter === 'UNSERVED'}
          onPress={() => onChangeFilter('UNSERVED')}
        />
        <AppTag
          label={t('table_detail.items_filter_ready', { count: readyCount })}
          size="sm"
          variant="soft"
          tone="primary"
          selected={itemFilter === 'READY'}
          onPress={() => onChangeFilter('READY')}
        />
        <AppTag
          label={t('table_detail.items_filter_served', { count: servedCount })}
          size="sm"
          variant="soft"
          tone="success"
          selected={itemFilter === 'SERVED'}
          onPress={() => onChangeFilter('SERVED')}
        />
      </ScrollView>
    </View>
  );
};

export default memo(TableOrderControls);
