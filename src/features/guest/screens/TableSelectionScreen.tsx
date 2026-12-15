import React, { memo, useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, useWindowDimensions, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppPress from '@/components/ui/appPress/AppPress';
import AppTag from '@/components/ui/appTag/AppTag';
import AppInputSearch from '@/components/ui/appTextInput/AppInputSearch';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import { toast } from '@/components/ui/alert/useAlertStore';
import { useStyles } from '@/theme/useStyles';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useAuthStore } from '@/store/useAuthStore';
import { normalizeApiError } from '@/api/apiClient';
import type { TableResponse, TableStatus } from '@/api/types';
import NavigationService from '@/navigation/NavigationService';
import { guestApi } from '../api/guestApi';
import { useGuestOrderStore } from '../store/useGuestOrderStore';
import { createTableSelectionStyles } from './TableSelectionScreen.styles';

const AREA_OPTIONS = ['Tất cả', 'Tầng 1', 'Tầng 2', 'Sân vườn', 'VIP'] as const;
const STATUS_OPTIONS = [
  { labelKey: 'guest.filter_all', value: undefined },
  { labelKey: 'guest.table_available', value: 'AVAILABLE' },
  { labelKey: 'guest.table_occupied', value: 'OCCUPIED' },
] as const;

const PAGE_SIZE = 20;

interface TableCardProps {
  table: TableResponse;
  isSelected: boolean;
  onSelect: (table: TableResponse) => void;
  styles: ReturnType<typeof createTableSelectionStyles>;
}

const TableCard = memo<TableCardProps>(({ table, isSelected, onSelect, styles }) => {
  const tone =
    table.status === 'AVAILABLE' ? 'success' : table.status === 'OCCUPIED' ? 'warning' : 'neutral';

  return (
    <View style={styles.cardWrapper}>
      <AppPress
        disableAnimation
        onPress={() => onSelect(table)}
        style={[styles.tableCard, isSelected && styles.tableCardSelected]}>
        <View style={styles.cardHeader}>
          <AppText variant="caption" color="secondary" weight="semibold" numberOfLines={1}>
            {table.code}
          </AppText>
          <AppTag label={table.statusLabel} tone={tone} variant="soft" size="sm" />
        </View>

        <AppText variant="h3" numberOfLines={2}>
          {table.name}
        </AppText>

        <View style={styles.cardMeta}>
          <AppText variant="caption" color="secondary">
            {table.area}
          </AppText>
          <AppText variant="caption" color="primary" weight="semibold">
            {table.capacity} ghế
          </AppText>
        </View>
      </AppPress>
    </View>
  );
});

const TableSelectionScreen: React.FC = () => {
  const { t } = useTranslation();
  const styles = useStyles(createTableSelectionStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const { width } = useWindowDimensions();
  const numColumns = width >= 720 ? 3 : 2;

  const selectedTableId = useGuestOrderStore(state => state.selectedTable?.id);
  const selectTable = useGuestOrderStore(state => state.selectTable);
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);

  const [tables, setTables] = useState<TableResponse[]>([]);
  const [keyword, setKeyword] = useState('');
  const [selectedArea, setSelectedArea] = useState<string>('Tất cả');
  const [selectedStatus, setSelectedStatus] = useState<TableStatus | undefined>(undefined);
  const [page, setPage] = useState(0);
  const [isLast, setIsLast] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const fetchTables = useCallback(
    async (nextPage: number, modeType: 'initial' | 'refresh' | 'more') => {
      if (modeType === 'initial') setIsLoading(true);
      if (modeType === 'refresh') setIsRefreshing(true);
      if (modeType === 'more') setIsLoadingMore(true);

      try {
        const result = await guestApi.searchTables({
          keyword: keyword.trim() || undefined,
          area: selectedArea === 'Tất cả' ? undefined : selectedArea,
          status: selectedStatus,
          page: nextPage,
          size: PAGE_SIZE,
        });
        setTables(prev => (nextPage === 0 ? result.content : [...prev, ...result.content]));
        setPage(result.page);
        setIsLast(result.last);
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
        setIsLoadingMore(false);
      }
    },
    [keyword, selectedArea, selectedStatus],
  );

  useEffect(() => {
    fetchTables(0, 'initial');
  }, [fetchTables]);

  const handleRefresh = useCallback(() => {
    fetchTables(0, 'refresh');
  }, [fetchTables]);

  const handleLoadMore = useCallback(() => {
    if (isLoading || isRefreshing || isLoadingMore || isLast) return;
    fetchTables(page + 1, 'more');
  }, [fetchTables, isLast, isLoading, isLoadingMore, isRefreshing, page]);

  const handleSelectTable = useCallback(
    async (table: TableResponse) => {
      let existingOrderId: number | null | undefined;
      if (table.status === 'OCCUPIED' && isAuthenticated) {
        try {
          const openOrder = await guestApi.findOpenOrderByTable(table.id);
          existingOrderId = openOrder?.id ?? null;
        } catch {
          existingOrderId = undefined;
        }
      } else if (table.status === 'AVAILABLE') {
        existingOrderId = null;
      }

      selectTable(table, existingOrderId);
      NavigationService.navigate('MenuScreen');
    },
    [isAuthenticated, selectTable],
  );

  const renderItem = useCallback(
    ({ item }: { item: TableResponse }) => (
      <TableCard
        table={item}
        isSelected={item.id === selectedTableId}
        onSelect={handleSelectTable}
        styles={styles}
      />
    ),
    [handleSelectTable, selectedTableId, styles],
  );

  const keyExtractor = useCallback((item: TableResponse) => String(item.id), []);

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader title={t('guest.tables_title')} subtitle={t('guest.tables_subtitle')} />

        <View style={styles.filterSection}>
          <AppInputSearch
            value={keyword}
            onChangeText={setKeyword}
            placeholder={t('guest.search_table_placeholder')}
          />

          <View style={styles.chipRow}>
            {AREA_OPTIONS.map(area => (
              <AppTag
                key={area}
                label={area}
                size="sm"
                variant="soft"
                tone="primary"
                selected={selectedArea === area}
                onPress={() => setSelectedArea(area)}
              />
            ))}
          </View>

          <View style={styles.chipRow}>
            {STATUS_OPTIONS.map(option => (
              <AppTag
                key={option.labelKey}
                label={t(option.labelKey)}
                size="sm"
                variant="outline"
                tone="primary"
                selected={selectedStatus === option.value}
                onPress={() => setSelectedStatus(option.value)}
              />
            ))}
          </View>
        </View>

        <FlashList
          data={tables}
          numColumns={numColumns}
          key={numColumns}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          drawDistance={600}
          scrollEventThrottle={8}
          contentContainerStyle={styles.listContent}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.35}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={theme.primary}
            />
          }
          ListEmptyComponent={
            isLoading ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator color={theme.primary} />
              </View>
            ) : (
              <EmptyState
                title={t('guest.empty_tables_title')}
                description={t('guest.empty_tables_desc')}
                actionLabel={t('guest.reload')}
                onAction={handleRefresh}
              />
            )
          }
          ListFooterComponent={
            isLoadingMore ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator color={theme.primary} />
              </View>
            ) : null
          }
        />
      </View>
    </AppScreen>
  );
};

export default memo(TableSelectionScreen);
