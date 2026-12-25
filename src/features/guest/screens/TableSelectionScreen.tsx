import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppPress from '@/components/ui/appPress/AppPress';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import AppInputSearch from '@/components/ui/appTextInput/AppInputSearch';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import TableCard from '../components/tables/TableCard';
import CreateTableSheet from '../components/tables/CreateTableSheet';
import { toast } from '@/components/ui/alert/useAlertStore';
import { useStyles } from '@/theme/useStyles';
import { useResponsive } from '@/theme/Responsive';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useAuthStore } from '@/store/useAuthStore';
import { normalizeApiError } from '@/api/apiClient';
import type { FloorResponse, TableResponse, TableStatus } from '@/api/types';
import NavigationService from '@/navigation/NavigationService';
import useRenderLog from '@/hooks/useRenderLog';
import { useRealtimeReload } from '@/features/realtime';
import { guestApi } from '../api/guestApi';
import { useGuestOrderStore } from '../store/useGuestOrderStore';
import {
  FLASHLIST_STABLE_CONFIG,
  isSameFloorsList,
  isSameTablesList,
  mergeUniqueById,
} from '../utils/snapshotEquality';
import { createTableSelectionStyles } from './TableSelectionScreen.styles';

let cachedFloors: FloorResponse[] = [];
let cachedDefaultTables: {
  content: TableResponse[];
  page: number;
  last: boolean;
} | null = null;

const ALL_AREA_KEY = '__ALL__';

const STATUS_OPTIONS = [
  { labelKey: 'guest.filter_all', value: undefined, tone: 'primary' as const },
  { labelKey: 'guest.table_available', value: 'AVAILABLE' as const, tone: 'success' as const },
  { labelKey: 'guest.table_occupied', value: 'OCCUPIED' as const, tone: 'warning' as const },
  { labelKey: 'guest.table_reserved', value: 'RESERVED' as const, tone: 'neutral' as const },
  { labelKey: 'guest.table_locked', value: 'LOCKED' as const, tone: 'error' as const },
] as const;

const PAGE_SIZE = 20;

const TableSelectionScreen: React.FC = () => {
  const { t } = useTranslation();
  const hasLoadedRef = useRef(Boolean(cachedDefaultTables));
  const isFetchingMoreRef = useRef(false);
  const isFirstFilterEffectRef = useRef(true);
  const requestGenRef = useRef(0);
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

  const [floors, setFloors] = useState<FloorResponse[]>(() => cachedFloors);
  const [tables, setTables] = useState<TableResponse[]>(() => cachedDefaultTables?.content ?? []);
  const [keyword, setKeyword] = useState('');
  const [selectedArea, setSelectedArea] = useState<string>(ALL_AREA_KEY);
  const [selectedStatus, setSelectedStatus] = useState<TableStatus | undefined>(undefined);
  const [page, setPage] = useState(() => cachedDefaultTables?.page ?? 0);
  const [isLast, setIsLast] = useState(() => cachedDefaultTables?.last ?? false);
  const [isLoading, setIsLoading] = useState(() => !cachedDefaultTables);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [showCreateSheet, setShowCreateSheet] = useState(false);

  useRenderLog('TableSelectionScreen');

  const areaOptions = useMemo(() => {
    const names = floors.map(floor => floor.name);
    return [ALL_AREA_KEY, ...names];
  }, [floors]);

  const isDefaultFilter = !keyword.trim() && selectedArea === ALL_AREA_KEY && !selectedStatus;
  const filtersRef = useRef({ keyword, selectedArea, selectedStatus, isDefaultFilter });
  filtersRef.current = { keyword, selectedArea, selectedStatus, isDefaultFilter };

  const fetchScreenData = useCallback(
    async (
      nextPage: number,
      modeType: 'initial' | 'refresh' | 'more' | 'silent',
      forceFloors = false,
    ) => {
      if (!isAuthenticated) {
        setIsLoading(false);
        return;
      }
      if (modeType === 'more') {
        if (isFetchingMoreRef.current) return;
        isFetchingMoreRef.current = true;
        setIsLoadingMore(true);
      } else {
        requestGenRef.current += 1;
        isFetchingMoreRef.current = false;
        if (modeType === 'initial') {
          setIsLoading(true);
        } else if (modeType === 'refresh') {
          setIsRefreshing(true);
        }
      }

      const gen = requestGenRef.current;
      const {
        keyword: curKeyword,
        selectedArea: curArea,
        selectedStatus: curStatus,
        isDefaultFilter: curIsDefault,
      } = filtersRef.current;

      try {
        const shouldFetchFloors =
          nextPage === 0 && (forceFloors || cachedFloors.length === 0 || modeType === 'refresh');
        const [floorList, tableResult] = await Promise.all([
          shouldFetchFloors ? guestApi.getFloors().catch(() => null) : Promise.resolve(null),
          guestApi.searchTables({
            keyword: curKeyword.trim() || undefined,
            area: curArea === ALL_AREA_KEY ? undefined : curArea,
            status: curStatus,
            page: nextPage,
            size: PAGE_SIZE,
          }),
        ]);

        if (gen !== requestGenRef.current) return;

        if (floorList) {
          cachedFloors = floorList;
          setFloors(prev => (isSameFloorsList(prev, floorList) ? prev : floorList));
        }

        if (nextPage === 0 && curIsDefault) {
          cachedDefaultTables = {
            content: tableResult.content,
            page: tableResult.page,
            last: tableResult.last,
          };
        }

        if (nextPage === 0) {
          setTables(prev =>
            isSameTablesList(prev, tableResult.content) ? prev : tableResult.content,
          );
        } else {
          setTables(prev => mergeUniqueById(prev, tableResult.content));
        }
        setPage(tableResult.page);
        setIsLast(tableResult.last);
        hasLoadedRef.current = true;
      } catch (error) {
        if (gen === requestGenRef.current) {
          toast.error(normalizeApiError(error).message);
        }
      } finally {
        if (modeType === 'more' && gen === requestGenRef.current) {
          isFetchingMoreRef.current = false;
          setIsLoadingMore(false);
        } else if (gen === requestGenRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
          setIsLoadingMore(false);
        }
      }
    },
    [isAuthenticated],
  );

  useFocusEffect(
    useCallback(() => {
      fetchScreenData(0, hasLoadedRef.current ? 'silent' : 'initial', true);
    }, [fetchScreenData]),
  );

  useEffect(() => {
    if (isFirstFilterEffectRef.current) {
      isFirstFilterEffectRef.current = false;
      return;
    }
    const timer = setTimeout(() => {
      fetchScreenData(0, 'silent', false);
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchScreenData, keyword, selectedArea, selectedStatus]);

  useRealtimeReload(
    [
      'ORDER_CREATED',
      'ORDER_ITEM_ADDED',
      'ORDER_ITEM_CANCELLED',
      'ORDER_CANCELLED',
      'PAYMENT_REQUESTED',
      'PAYMENT_COMPLETED',
    ],
    () => {
      fetchScreenData(0, 'silent');
    },
  );

  const handleRefresh = useCallback(() => {
    fetchScreenData(0, 'refresh');
  }, [fetchScreenData]);

  const handleLoadMore = useCallback(() => {
    if (isLoading || isRefreshing || isLoadingMore || isLast || isFetchingMoreRef.current) return;
    fetchScreenData(page + 1, 'more');
  }, [fetchScreenData, isLast, isLoading, isLoadingMore, isRefreshing, page]);

  const handleOpenTableDetail = useCallback((table: TableResponse) => {
    NavigationService.navigate('TableDetailScreen', { tableId: table.id });
  }, []);

  const handleOpenCreateSheet = useCallback(() => setShowCreateSheet(true), []);
  const handleCloseCreateSheet = useCallback(() => setShowCreateSheet(false), []);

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

  const getItemType = useCallback(() => 'table', []);

  const keyExtractor = useCallback((item: TableResponse) => String(item.id), []);

  const tableListNode = (
    <FlashList
      data={tables}
      numColumns={numColumns}
      key={`tables-${numColumns}-${isTabletLandscape ? 'land' : 'port'}`}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      getItemType={getItemType}
      maintainVisibleContentPosition={FLASHLIST_STABLE_CONFIG}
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
                        disableAnimation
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
                        disableAnimation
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
              <AppInputSearch
                value={keyword}
                onChangeText={setKeyword}
                placeholder={t('guest.search_table_placeholder')}
              />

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

        <CreateTableSheet
          visible={showCreateSheet}
          floors={floors}
          isTabletLandscape={isTabletLandscape}
          onClose={handleCloseCreateSheet}
          onCreated={handleRefresh}
          styles={styles}
        />
      </View>
    </AppScreen>
  );
};

export default memo(TableSelectionScreen);
