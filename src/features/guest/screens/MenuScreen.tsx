import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import type { StaticScreenProps } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppTag from '@/components/ui/appTag/AppTag';
import AppInputSearch from '@/components/ui/appTextInput/AppInputSearch';
import MenuItemCard from '../components/menu/MenuItemCard';
import MenuCartSidebar from '../components/menu/MenuCartSidebar';
import MenuPhoneFooterBar from '../components/menu/MenuPhoneFooterBar';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import { toast } from '@/components/ui/alert/useAlertStore';
import { useStyles } from '@/theme/useStyles';
import { useResponsive } from '@/theme/Responsive';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { normalizeApiError } from '@/api/apiClient';
import type { CategoryResponse, MenuItemResponse } from '@/api/types';
import NavigationService from '@/navigation/NavigationService';
import useRenderLog from '@/hooks/useRenderLog';
import { guestApi } from '../api/guestApi';
import { FLASHLIST_STABLE_CONFIG, mergeUniqueById } from '../utils/snapshotEquality';
import { useGuestOrderStore } from '../store/useGuestOrderStore';
import { createMenuStyles } from './MenuScreen.styles';

const PAGE_SIZE = 20;

let cachedCategories: CategoryResponse[] = [];
let cachedDefaultMenu: { content: MenuItemResponse[]; page: number; last: boolean } | null = null;

const areMenuItemsEqual = (a: MenuItemResponse[], b: MenuItemResponse[]): boolean =>
  a.length === b.length &&
  a.every(
    (item, idx) =>
      item.id === b[idx]?.id &&
      item.status === b[idx]?.status &&
      item.price === b[idx]?.price &&
      item.name === b[idx]?.name &&
      item.imageUrl === b[idx]?.imageUrl,
  );

type MenuListState = {
  items: MenuItemResponse[];
  page: number;
  isLast: boolean;
  isLoading: boolean;
  isRefreshing: boolean;
  isLoadingMore: boolean;
};

type Props = {
  route?: StaticScreenProps<{ staffMode?: boolean } | undefined>['route'];
};

const MenuScreen: React.FC<Props> = ({ route }) => {
  const staffMode = Boolean(route?.params?.staffMode);
  const { t } = useTranslation();
  const styles = useStyles(createMenuStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const { width, isTablet, isTabletLandscape } = useResponsive();
  const numColumns = isTabletLandscape ? (width >= 940 ? 3 : 2) : isTablet ? 2 : 1;

  const boundTable = useGuestOrderStore(state => state.boundTable);
  const staffTargetTable = useGuestOrderStore(state => state.staffTargetTable);
  const activeOrderId = useGuestOrderStore(state =>
    staffMode ? state.staffActiveOrderId : state.activeOrderId,
  );
  const targetTable = staffMode ? staffTargetTable : boundTable;

  const [categories, setCategories] = useState<CategoryResponse[]>(() => cachedCategories);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | undefined>(undefined);
  const [keyword, setKeyword] = useState('');
  const [menuData, setMenuData] = useState<MenuListState>(() => ({
    items: cachedDefaultMenu?.content ?? [],
    page: cachedDefaultMenu?.page ?? 0,
    isLast: cachedDefaultMenu?.last ?? false,
    isLoading: !cachedDefaultMenu,
    isRefreshing: false,
    isLoadingMore: false,
  }));
  const isFetchingMoreRef = useRef(false);
  const requestGenRef = useRef(0);
  const isFirstFilterEffectRef = useRef(true);

  useRenderLog('MenuScreen');

  const fetchMenu = useCallback(
    async (
      nextPage: number,
      modeType: 'initial' | 'refresh' | 'more' | 'silent',
      alsoFetchCategories = false,
    ) => {
      if (modeType === 'more') {
        if (isFetchingMoreRef.current) return;
        isFetchingMoreRef.current = true;
        setMenuData(prev => ({ ...prev, isLoadingMore: true }));
      } else {
        requestGenRef.current += 1;
        isFetchingMoreRef.current = false;
      }

      const gen = requestGenRef.current;
      const trimmedKeyword = keyword.trim();
      const isDefaultQuery =
        nextPage === 0 && trimmedKeyword === '' && selectedCategoryId === undefined;

      if (modeType === 'initial') {
        setMenuData(prev => ({
          ...prev,
          isLoading: !(isDefaultQuery && cachedDefaultMenu),
        }));
      } else if (modeType === 'refresh') {
        setMenuData(prev => ({ ...prev, isRefreshing: true }));
      }

      try {
        const categoriesPromise = alsoFetchCategories
          ? guestApi.getCategories()
          : Promise.resolve<CategoryResponse[] | null>(null);
        const menuPromise = guestApi.searchMenuItems({
          keyword: trimmedKeyword || undefined,
          categoryId: selectedCategoryId,
          page: nextPage,
          size: PAGE_SIZE,
        });

        const [fetchedCategories, result] = await Promise.all([categoriesPromise, menuPromise]);
        if (gen !== requestGenRef.current) return;

        if (fetchedCategories) {
          cachedCategories = fetchedCategories;
          setCategories(fetchedCategories);
        }

        if (isDefaultQuery) {
          cachedDefaultMenu = {
            content: result.content,
            page: result.page,
            last: result.last,
          };
        }

        setMenuData(prev => {
          const nextItems =
            nextPage === 0 ? result.content : mergeUniqueById(prev.items, result.content);
          if (
            nextPage === 0 &&
            !prev.isLoading &&
            !prev.isRefreshing &&
            !prev.isLoadingMore &&
            prev.page === result.page &&
            prev.isLast === result.last &&
            areMenuItemsEqual(prev.items, nextItems)
          ) {
            return prev;
          }
          return {
            items: nextItems,
            page: result.page,
            isLast: result.last,
            isLoading: false,
            isRefreshing: false,
            isLoadingMore: false,
          };
        });
      } catch (error) {
        if (gen !== requestGenRef.current) return;
        toast.error(normalizeApiError(error).message);
        setMenuData(prev =>
          prev.isLoading || prev.isRefreshing || prev.isLoadingMore
            ? { ...prev, isLoading: false, isRefreshing: false, isLoadingMore: false }
            : prev,
        );
      } finally {
        if (modeType === 'more' && gen === requestGenRef.current) {
          isFetchingMoreRef.current = false;
        }
      }
    },
    [keyword, selectedCategoryId],
  );

  useEffect(() => {
    const needCategories = cachedCategories.length === 0;
    if (isFirstFilterEffectRef.current) {
      isFirstFilterEffectRef.current = false;
      const isDefaultMount = keyword.trim() === '' && selectedCategoryId === undefined;
      const modeType = isDefaultMount && cachedDefaultMenu ? 'silent' : 'initial';
      fetchMenu(0, modeType, needCategories);
      return;
    }
    const timer = setTimeout(() => {
      fetchMenu(0, 'initial', needCategories);
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchMenu, keyword, selectedCategoryId]);

  const handleRefresh = useCallback(() => {
    fetchMenu(0, 'refresh', cachedCategories.length === 0);
  }, [fetchMenu]);

  const { items, page, isLast, isLoading, isRefreshing, isLoadingMore } = menuData;

  const handleLoadMore = useCallback(() => {
    if (isLoading || isRefreshing || isLoadingMore || isLast || isFetchingMoreRef.current) return;
    fetchMenu(page + 1, 'more', false);
  }, [fetchMenu, isLast, isLoading, isLoadingMore, isRefreshing, page]);

  const handleOpenActiveOrder = useCallback(() => {
    if (!activeOrderId) return;
    NavigationService.navigate('OrderDetailScreen', { orderId: activeOrderId, staffMode });
  }, [activeOrderId, staffMode]);

  const addLabel = t('guest.add_dish_cta');
  const isDark = mode === 'dark';

  const renderItem = useCallback(
    ({ item }: { item: MenuItemResponse }) => (
      <MenuItemCard
        item={item}
        staffMode={staffMode}
        isTablet={isTablet}
        isDark={isDark}
        addLabel={addLabel}
        styles={styles}
      />
    ),
    [addLabel, isDark, isTablet, staffMode, styles],
  );

  const getItemType = useCallback(
    (item: MenuItemResponse) => (item.status === 'SOLD_OUT' ? 'sold_out' : 'available'),
    [],
  );

  const keyExtractor = useCallback((item: MenuItemResponse) => String(item.id), []);

  const headerSubtitle = targetTable
    ? `${targetTable.name} (${targetTable.area})`
    : t('guest.no_table_selected');

  const categoryChipsNode = (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.categoryRow}>
      <AppTag
        label={t('guest.filter_all')}
        size={isTablet ? 'lg' : 'sm'}
        variant="soft"
        tone="primary"
        selected={selectedCategoryId === undefined}
        onPress={() => setSelectedCategoryId(undefined)}
      />
      {categories.map(category => (
        <AppTag
          key={category.id}
          label={category.name}
          size={isTablet ? 'lg' : 'sm'}
          variant="soft"
          tone="primary"
          selected={selectedCategoryId === category.id}
          onPress={() => setSelectedCategoryId(category.id)}
        />
      ))}
    </ScrollView>
  );

  const menuListNode = (
    <FlashList
      data={items}
      numColumns={numColumns}
      key={`menu-${numColumns}-${isTabletLandscape ? 'land' : 'port'}`}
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
            title={t('guest.empty_menu_title')}
            description={t('guest.empty_menu_desc')}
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
          title={t('guest.menu_title')}
          badge={targetTable?.code}
          subtitle={headerSubtitle}
          rightComponent={
            activeOrderId ? (
              <AppTag
                label={t('guest.view_order_short')}
                tone="primary"
                variant="soft"
                size={isTablet ? 'md' : 'sm'}
                onPress={handleOpenActiveOrder}
              />
            ) : undefined
          }
        />

        {isTabletLandscape ? (
          <View style={styles.landscapeShell}>
            <View style={styles.landscapeMain}>
              <View style={styles.landscapeTopControls}>
                <View style={styles.landscapeSearchWrap}>
                  <AppInputSearch
                    value={keyword}
                    onChangeText={setKeyword}
                    placeholder={t('guest.search_menu_placeholder')}
                  />
                </View>
                <View style={styles.landscapeCategoriesWrap}>{categoryChipsNode}</View>
              </View>
              {menuListNode}
            </View>

            <MenuCartSidebar staffMode={staffMode} styles={styles} />
          </View>
        ) : (
          <>
            <View style={styles.filterHeader}>
              <AppInputSearch
                value={keyword}
                onChangeText={setKeyword}
                placeholder={t('guest.search_menu_placeholder')}
              />
              {categoryChipsNode}
            </View>

            {menuListNode}

            <MenuPhoneFooterBar staffMode={staffMode} isTablet={isTablet} styles={styles} />
          </>
        )}
      </View>
    </AppScreen>
  );
};

export default memo(MenuScreen);
