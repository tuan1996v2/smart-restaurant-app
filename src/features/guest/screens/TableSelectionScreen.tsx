import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useIsFocused } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppPress from '@/components/ui/appPress/AppPress';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import AppInputSearch from '@/components/ui/appTextInput/AppInputSearch';
import AppTextInput from '@/components/ui/appTextInput/AppTextInput';
import AppBottomSheet from '@/components/ui/bottomSheet/AppBottomSheet';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import { toast } from '@/components/ui/alert/useAlertStore';
import { GlobalLoading } from '@/store/useLoadingStore';
import { useStyles } from '@/theme/useStyles';
import { useResponsive } from '@/theme/Responsive';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useAuthStore } from '@/store/useAuthStore';
import { normalizeApiError } from '@/api/apiClient';
import type { FloorResponse, TableResponse, TableStatus } from '@/api/types';
import NavigationService from '@/navigation/NavigationService';
import { guestApi } from '../api/guestApi';
import { useGuestOrderStore } from '../store/useGuestOrderStore';
import { createTableSelectionStyles } from './TableSelectionScreen.styles';

const ALL_AREA_KEY = '__ALL__';

const STATUS_OPTIONS = [
  { labelKey: 'guest.filter_all', value: undefined, tone: 'primary' as const },
  { labelKey: 'guest.table_available', value: 'AVAILABLE' as const, tone: 'success' as const },
  { labelKey: 'guest.table_occupied', value: 'OCCUPIED' as const, tone: 'warning' as const },
  { labelKey: 'guest.table_reserved', value: 'RESERVED' as const, tone: 'neutral' as const },
  { labelKey: 'guest.table_locked', value: 'LOCKED' as const, tone: 'error' as const },
] as const;

const PAGE_SIZE = 20;

interface TableCardProps {
  table: TableResponse;
  isBoundHere: boolean;
  isTablet: boolean;
  onSelect: (table: TableResponse) => void;
  styles: ReturnType<typeof createTableSelectionStyles>;
}

const TableCard = memo<TableCardProps>(({ table, isBoundHere, isTablet, onSelect, styles }) => {
  const { t } = useTranslation();
  const tone =
    table.status === 'AVAILABLE'
      ? 'success'
      : table.status === 'OCCUPIED'
      ? 'warning'
      : table.status === 'LOCKED'
      ? 'error'
      : 'neutral';

  return (
    <View style={styles.cardWrapper}>
      <AppPress
        disableAnimation
        onPress={() => onSelect(table)}
        style={[
          styles.tableCard,
          table.status === 'AVAILABLE' && styles.tableCardAvailable,
          table.status === 'OCCUPIED' && styles.tableCardOccupied,
          table.status === 'LOCKED' && styles.tableCardLocked,
          isBoundHere && styles.tableCardSelected,
        ]}>
        <View style={styles.cardHeader}>
          <View style={styles.codePill}>
            <AppText
              variant="caption"
              color="primary"
              weight="bold"
              numberOfLines={1}
              style={styles.codeText}>
              {table.code}
            </AppText>
          </View>
          <AppTag label={table.statusLabel} tone={tone} variant="soft" size="sm" />
        </View>

        <View style={styles.cardBody}>
          <AppText variant={isTablet ? 'h3' : 'subtitle'} weight="bold" numberOfLines={2}>
            {table.name}
          </AppText>
          {table.paymentRequested || isBoundHere ? (
            <View style={styles.badgeRow}>
              {table.paymentRequested ? (
                <AppTag
                  label={t('table_detail.payment_badge')}
                  tone="error"
                  variant="soft"
                  size="sm"
                />
              ) : null}
              {isBoundHere ? (
                <AppTag
                  label={t('table_detail.bound_here_badge')}
                  tone="primary"
                  variant="soft"
                  size="sm"
                />
              ) : null}
            </View>
          ) : null}
          {table.deviceBound ? (
            <AppText variant="caption" color="secondary" numberOfLines={1}>
              {t('table_detail.device_compact_prefix', {
                name: table.boundDeviceName || t('table_detail.device_bound_badge'),
              })}
            </AppText>
          ) : null}
        </View>

        <View style={styles.cardMeta}>
          <AppText variant="caption" color="secondary" numberOfLines={1} style={styles.areaText}>
            {table.area}
          </AppText>
          <View style={styles.capacityPill}>
            <AppText variant="caption" color="primary" weight="bold">
              {t('table_detail.seats_count', { count: table.capacity })}
            </AppText>
          </View>
        </View>
      </AppPress>
    </View>
  );
});

const TableSelectionScreen: React.FC = () => {
  const { t } = useTranslation();
  const isFocused = useIsFocused();
  const styles = useStyles(createTableSelectionStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const { isTablet, isTabletLandscape } = useResponsive();
  const numColumns = isTabletLandscape ? 3 : 2;

  const boundTableId = useGuestOrderStore(state => state.boundTable?.id);
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const userRole = useAuthStore(state => state.user?.role);

  const isManagerOrAdmin = userRole === 'ADMIN' || userRole === 'MANAGER';
  const canBindIpad = userRole === 'ADMIN' || userRole === 'MANAGER' || userRole === 'WAITER';

  const [floors, setFloors] = useState<FloorResponse[]>([]);
  const [tables, setTables] = useState<TableResponse[]>([]);
  const [keyword, setKeyword] = useState('');
  const [selectedArea, setSelectedArea] = useState<string>(ALL_AREA_KEY);
  const [selectedStatus, setSelectedStatus] = useState<TableStatus | undefined>(undefined);
  const [page, setPage] = useState(0);
  const [isLast, setIsLast] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Create Table Sheet (ADMIN / MANAGER)
  const [showCreateSheet, setShowCreateSheet] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newArea, setNewArea] = useState('');
  const [newCapacity, setNewCapacity] = useState('4');

  const areaOptions = useMemo(() => {
    const names = floors.map(floor => floor.name);
    return [ALL_AREA_KEY, ...names];
  }, [floors]);

  const fetchFloors = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const data = await guestApi.getFloors();
      setFloors(data);
    } catch {
      // Non-blocking: floor list still keeps "All"
    }
  }, [isAuthenticated]);

  const fetchTables = useCallback(
    async (nextPage: number, modeType: 'initial' | 'refresh' | 'more') => {
      if (!isAuthenticated) {
        setIsLoading(false);
        return;
      }
      if (modeType === 'initial') setIsLoading(true);
      if (modeType === 'refresh') setIsRefreshing(true);
      if (modeType === 'more') setIsLoadingMore(true);

      try {
        const result = await guestApi.searchTables({
          keyword: keyword.trim() || undefined,
          area: selectedArea === ALL_AREA_KEY ? undefined : selectedArea,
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
    [isAuthenticated, keyword, selectedArea, selectedStatus],
  );

  useEffect(() => {
    if (isFocused) {
      fetchFloors();
      fetchTables(0, 'initial');
    }
  }, [fetchFloors, fetchTables, isFocused]);

  const handleRefresh = useCallback(() => {
    fetchFloors();
    fetchTables(0, 'refresh');
  }, [fetchFloors, fetchTables]);

  const handleLoadMore = useCallback(() => {
    if (isLoading || isRefreshing || isLoadingMore || isLast) return;
    fetchTables(page + 1, 'more');
  }, [fetchTables, isLast, isLoading, isLoadingMore, isRefreshing, page]);

  const handleOpenTableDetail = useCallback((table: TableResponse) => {
    NavigationService.navigate('TableDetailScreen', { tableId: table.id });
  }, []);

  const handleOpenCreateSheet = useCallback(() => {
    setNewCode('');
    setNewName('');
    setNewArea(floors[0]?.name ?? 'Tầng 1');
    setNewCapacity('4');
    setShowCreateSheet(true);
  }, [floors]);

  const handleCreateTable = useCallback(async () => {
    const code = newCode.trim().toUpperCase();
    const name = newName.trim();
    const area = newArea.trim();
    const capacity = Number.parseInt(newCapacity.trim(), 10);

    if (!code || !name || !area || !Number.isFinite(capacity) || capacity < 1) {
      toast.warning(t('table_detail.table_form_invalid'));
      return;
    }

    GlobalLoading.show(t('table_detail.creating_table'));
    try {
      await guestApi.createTable({ code, name, area, capacity });
      toast.success(t('table_detail.created_table_success'));
      setShowCreateSheet(false);
      handleRefresh();
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      GlobalLoading.hide();
    }
  }, [handleRefresh, newArea, newCapacity, newCode, newName, t]);

  const renderItem = useCallback(
    ({ item }: { item: TableResponse }) => (
      <TableCard
        table={item}
        isBoundHere={item.id === boundTableId}
        isTablet={isTablet}
        onSelect={handleOpenTableDetail}
        styles={styles}
      />
    ),
    [boundTableId, handleOpenTableDetail, isTablet, styles],
  );

  const keyExtractor = useCallback((item: TableResponse) => String(item.id), []);

  const tableListNode = (
    <FlashList
      data={tables}
      numColumns={numColumns}
      key={`tables-${numColumns}-${isTabletLandscape ? 'land' : 'port'}`}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      drawDistance={600}
      scrollEventThrottle={8}
      contentContainerStyle={isTabletLandscape ? styles.landscapeListContent : styles.listContent}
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
  );

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader
          title={t('table_detail.floor_map_title')}
          subtitle={isTablet ? t('table_detail.floor_map_subtitle') : undefined}
          rightComponent={
            isAuthenticated ? (
              <View style={styles.headerActionsRow}>
                {isTablet && isManagerOrAdmin ? (
                  <AppTag
                    label={t('device_logs.header_short')}
                    tone="neutral"
                    variant="soft"
                    size="md"
                    onPress={() => NavigationService.navigate('DeviceLogsScreen')}
                  />
                ) : null}
                {isTablet && canBindIpad ? (
                  <AppTag
                    label={t('table_detail.quick_bind_short')}
                    tone="primary"
                    variant="outline"
                    size="md"
                    onPress={() => NavigationService.navigate('DeviceBindScreen')}
                  />
                ) : null}
                {isManagerOrAdmin ? (
                  <AppTag
                    label={t('table_detail.add_table_short')}
                    tone="primary"
                    variant="solid"
                    size={isTablet ? 'md' : 'sm'}
                    onPress={handleOpenCreateSheet}
                  />
                ) : null}
              </View>
            ) : undefined
          }
        />

        {!isAuthenticated ? (
          <EmptyState
            title={t('table_detail.staff_only_title')}
            description={t('table_detail.staff_only_desc')}
            actionLabel={t('restaurant.staff_login_cta')}
            onAction={() => NavigationService.navigate('LoginScreen')}
          />
        ) : isTabletLandscape ? (
          <View style={styles.landscapeShell}>
            <View style={styles.landscapeSidebar}>
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.sidebarScrollContent}>
                <AppInputSearch
                  value={keyword}
                  onChangeText={setKeyword}
                  placeholder={t('guest.search_table_placeholder')}
                />

                <View style={styles.sidebarSection}>
                  <AppText variant="label" color="secondary" style={styles.sidebarSectionTitle}>
                    {t('guest.area_filter_label')}
                  </AppText>
                  {areaOptions.map(area => {
                    const active = selectedArea === area;
                    const label = area === ALL_AREA_KEY ? t('guest.filter_all') : area;
                    return (
                      <AppPress
                        key={area}
                        onPress={() => setSelectedArea(area)}
                        style={[styles.sidebarButton, active && styles.sidebarButtonActive]}>
                        <AppText
                          variant="body"
                          weight={active ? 'bold' : 'semibold'}
                          color={active ? 'inverted' : undefined}>
                          {label}
                        </AppText>
                      </AppPress>
                    );
                  })}
                  {isManagerOrAdmin ? (
                    <AppButton
                      title={t('floors.manage_short')}
                      size="sm"
                      color={theme.info}
                      onPress={() => NavigationService.navigate('FloorManagementScreen')}
                    />
                  ) : null}
                </View>

                <View style={styles.sidebarSection}>
                  <AppText variant="label" color="secondary" style={styles.sidebarSectionTitle}>
                    {t('guest.status_filter_label')}
                  </AppText>
                  {STATUS_OPTIONS.map(option => {
                    const active = selectedStatus === option.value;
                    return (
                      <AppPress
                        key={option.labelKey}
                        onPress={() => setSelectedStatus(option.value)}
                        style={[styles.sidebarButton, active && styles.sidebarButtonActive]}>
                        <AppText
                          variant="body"
                          weight={active ? 'bold' : 'semibold'}
                          color={active ? 'inverted' : undefined}>
                          {t(option.labelKey)}
                        </AppText>
                      </AppPress>
                    );
                  })}
                </View>
              </ScrollView>
            </View>

            <View style={styles.landscapeMain}>{tableListNode}</View>
          </View>
        ) : (
          <>
            <View style={styles.filterSection}>
              <View style={styles.searchRow}>
                <View style={styles.searchInputWrap}>
                  <AppInputSearch
                    value={keyword}
                    onChangeText={setKeyword}
                    placeholder={t('guest.search_table_placeholder')}
                  />
                </View>
                <AppTag
                  label={t('guest.table_available')}
                  tone="success"
                  variant="soft"
                  size={isTablet ? 'lg' : 'md'}
                  selected={selectedStatus === 'AVAILABLE'}
                  onPress={() =>
                    setSelectedStatus(prev => (prev === 'AVAILABLE' ? undefined : 'AVAILABLE'))
                  }
                />
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalChipRow}>
                {STATUS_OPTIONS.map(option => (
                  <AppTag
                    key={option.labelKey}
                    label={t(option.labelKey)}
                    size={isTablet ? 'lg' : 'sm'}
                    variant="soft"
                    tone={option.tone}
                    selected={selectedStatus === option.value}
                    onPress={() => setSelectedStatus(option.value)}
                  />
                ))}
              </ScrollView>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalChipRow}>
                {areaOptions.map(area => (
                  <AppTag
                    key={area}
                    label={area === ALL_AREA_KEY ? t('guest.filter_all') : area}
                    size={isTablet ? 'lg' : 'sm'}
                    variant="outline"
                    tone="primary"
                    selected={selectedArea === area}
                    onPress={() => setSelectedArea(area)}
                  />
                ))}
                {isTablet && isManagerOrAdmin ? (
                  <AppTag
                    label={t('floors.manage_short')}
                    size="lg"
                    variant="outline"
                    tone="neutral"
                    onPress={() => NavigationService.navigate('FloorManagementScreen')}
                  />
                ) : null}
              </ScrollView>
            </View>

            {tableListNode}
          </>
        )}

        <AppBottomSheet
          visible={showCreateSheet}
          onClose={() => setShowCreateSheet(false)}
          title={t('table_detail.add_table_title')}
          snapPoints={[isTabletLandscape ? 0.86 : 0.72]}>
          <View style={styles.sheetContent}>
            <View style={styles.sheetDualRow}>
              <AppTextInput
                label={t('table_detail.table_code_label')}
                value={newCode}
                onChangeText={setNewCode}
                placeholder="101, 201, V01..."
                autoCapitalize="characters"
                containerStyle={styles.sheetCodeCol}
              />
              <AppTextInput
                label={t('table_detail.capacity_label')}
                value={newCapacity}
                onChangeText={setNewCapacity}
                keyboardType="number-pad"
                placeholder="4"
                containerStyle={styles.sheetCapacityCol}
              />
            </View>

            {isTabletLandscape ? (
              <View style={styles.sheetDualRow}>
                <AppTextInput
                  label={t('table_detail.table_name_label')}
                  value={newName}
                  onChangeText={setNewName}
                  placeholder="Bàn 05 - Tầng 1"
                  containerStyle={styles.sheetEqualCol}
                />
                <AppTextInput
                  label={t('table_detail.area_input_label')}
                  value={newArea}
                  onChangeText={setNewArea}
                  placeholder="Tầng 1"
                  containerStyle={styles.sheetEqualCol}
                />
              </View>
            ) : (
              <>
                <AppTextInput
                  label={t('table_detail.table_name_label')}
                  value={newName}
                  onChangeText={setNewName}
                  placeholder="Bàn 05 - Tầng 1"
                  containerStyle={styles.sheetInputCompact}
                />
                <AppTextInput
                  label={t('table_detail.area_input_label')}
                  value={newArea}
                  onChangeText={setNewArea}
                  placeholder="Tầng 1"
                  containerStyle={styles.sheetInputCompact}
                />
              </>
            )}

            <View>
              <AppText variant="label" color="secondary" style={styles.sheetSectionLabel}>
                {t('guest.area_filter_label')}
              </AppText>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalChipRow}>
                {floors.map(floor => (
                  <AppTag
                    key={floor.id}
                    label={floor.name}
                    size="sm"
                    variant="soft"
                    tone="primary"
                    selected={newArea === floor.name}
                    onPress={() => setNewArea(floor.name)}
                  />
                ))}
              </ScrollView>
            </View>

            <AppButton
              title={t('table_detail.add_table_cta')}
              size="lg"
              onPress={handleCreateTable}
            />
          </View>
        </AppBottomSheet>
      </View>
    </AppScreen>
  );
};

export default memo(TableSelectionScreen);
