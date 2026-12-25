import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppPress from '@/components/ui/appPress/AppPress';
import AppTag from '@/components/ui/appTag/AppTag';
import AppInputSearch from '@/components/ui/appTextInput/AppInputSearch';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import { toast, useAlertStore } from '@/components/ui/alert/useAlertStore';
import { GlobalLoading } from '@/store/useLoadingStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useResponsive } from '@/theme/Responsive';
import { useStyles } from '@/theme/useStyles';
import { normalizeApiError } from '@/api/apiClient';
import type {
  CategoryRequest,
  CategoryResponse,
  MenuItemRequest,
  MenuItemResponse,
  MenuItemStatus,
} from '@/api/types';
import { guestApi } from '@/features/guest/api/guestApi';
import { FLASHLIST_STABLE_CONFIG, mergeUniqueById } from '@/features/guest/utils/snapshotEquality';
import { adminApi } from '../api/adminApi';
import MenuManageItemRow from '../components/menuManagement/MenuManageItemRow';
import MenuFormSheet from '../components/menuManagement/MenuFormSheet';
import CategoryFormSheet from '../components/menuManagement/CategoryFormSheet';
import { createMenuManageStyles } from './MenuManagementScreen.styles';

type ManageTab = 'ITEMS' | 'CATEGORIES';
const PAGE_SIZE = 20;

const MenuManagementScreen: React.FC = () => {
  const { t } = useTranslation();
  const styles = useStyles(createMenuManageStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const { width, isTablet } = useResponsive();
  const numColumns = width >= 720 ? 2 : 1;

  const userRole = useAuthStore(state => state.user?.role);
  const canManageCrud = userRole === 'ADMIN' || userRole === 'MANAGER';

  const [activeTab, setActiveTab] = useState<ManageTab>('ITEMS');
  const [keyword, setKeyword] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | undefined>(undefined);
  const [statusFilter, setStatusFilter] = useState<MenuItemStatus | undefined>(undefined);

  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [items, setItems] = useState<MenuItemResponse[]>([]);
  const [page, setPage] = useState(0);
  const [isLast, setIsLast] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [updatingStatusId, setUpdatingStatusId] = useState<number | null>(null);

  const [showItemSheet, setShowItemSheet] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItemResponse | null>(null);
  const [showCatSheet, setShowCatSheet] = useState(false);
  const [editingCat, setEditingCat] = useState<CategoryResponse | null>(null);

  const hasLoadedRef = useRef(false);
  const isFirstFilterEffectRef = useRef(true);
  const isFetchingMoreRef = useRef(false);
  const requestGenRef = useRef(0);
  const filtersRef = useRef({ keyword, selectedCategoryId, statusFilter });
  filtersRef.current = { keyword, selectedCategoryId, statusFilter };

  const loadData = useCallback(
    async (
      nextPage: number,
      modeType: 'initial' | 'refresh' | 'more' | 'silent',
      forceCategories = false,
    ) => {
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
        selectedCategoryId: curCatId,
        statusFilter: curStatus,
      } = filtersRef.current;
      const shouldFetchCategories = nextPage === 0 && (forceCategories || !hasLoadedRef.current);

      try {
        const [cats, menuPage] = await Promise.all([
          shouldFetchCategories ? guestApi.getCategories() : Promise.resolve(null),
          guestApi.searchMenuItems({
            keyword: curKeyword.trim() || undefined,
            categoryId: curCatId,
            status: curStatus,
            page: nextPage,
            size: PAGE_SIZE,
          }),
        ]);
        if (gen !== requestGenRef.current) return;
        hasLoadedRef.current = true;
        if (cats) {
          setCategories(cats);
        }
        setItems(prev =>
          nextPage === 0 ? menuPage.content : mergeUniqueById(prev, menuPage.content),
        );
        setPage(menuPage.page);
        setIsLast(menuPage.last);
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
    [],
  );

  useFocusEffect(
    useCallback(() => {
      loadData(0, hasLoadedRef.current ? 'silent' : 'initial', !hasLoadedRef.current);
    }, [loadData]),
  );

  useEffect(() => {
    if (isFirstFilterEffectRef.current) {
      isFirstFilterEffectRef.current = false;
      return;
    }
    const timer = setTimeout(() => {
      loadData(0, 'silent', false);
    }, 250);
    return () => clearTimeout(timer);
  }, [keyword, loadData, selectedCategoryId, statusFilter]);

  const handleToggleItemStatus = useCallback(
    async (item: MenuItemResponse) => {
      const nextStatus: MenuItemStatus = item.status === 'AVAILABLE' ? 'SOLD_OUT' : 'AVAILABLE';
      setUpdatingStatusId(item.id);
      try {
        const updated = await adminApi.updateMenuItemStatus(item.id, nextStatus);
        setItems(prev => prev.map(entry => (entry.id === updated.id ? updated : entry)));
        toast.success(
          nextStatus === 'AVAILABLE'
            ? t('menu_manage.marked_available', { name: updated.name })
            : t('menu_manage.marked_sold_out', { name: updated.name }),
        );
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        setUpdatingStatusId(null);
      }
    },
    [t],
  );

  const handleSubmitItem = useCallback(
    async (payload: MenuItemRequest, editingId?: number) => {
      GlobalLoading.show(t('menu_manage.saving_item'));
      try {
        if (editingId) {
          await adminApi.updateMenuItem(editingId, payload);
          toast.success(t('menu_manage.item_updated'));
        } else {
          await adminApi.createMenuItem(payload);
          toast.success(t('menu_manage.item_created'));
        }
        setShowItemSheet(false);
        setEditingItem(null);
        loadData(0, 'silent');
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        GlobalLoading.hide();
      }
    },
    [loadData, t],
  );

  const handleDeleteItem = useCallback(
    (item: MenuItemResponse) => {
      useAlertStore.getState().showAlert({
        title: t('menu_manage.delete_item_title'),
        content: t('menu_manage.delete_item_confirm', { name: item.name }),
        buttons: [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('common.delete'),
            style: 'destructive',
            onPress: async () => {
              GlobalLoading.show(t('menu_manage.deleting_item'));
              try {
                await adminApi.deleteMenuItem(item.id);
                toast.success(t('menu_manage.item_deleted'));
                loadData(0, 'silent');
              } catch (error) {
                toast.error(normalizeApiError(error).message);
              } finally {
                GlobalLoading.hide();
              }
            },
          },
        ],
      });
    },
    [loadData, t],
  );

  const handleSubmitCategory = useCallback(
    async (payload: CategoryRequest, editingId?: number) => {
      GlobalLoading.show(t('menu_manage.saving_category'));
      try {
        if (editingId) {
          await adminApi.updateCategory(editingId, payload);
          toast.success(t('menu_manage.category_updated'));
        } else {
          await adminApi.createCategory(payload);
          toast.success(t('menu_manage.category_created'));
        }
        setShowCatSheet(false);
        setEditingCat(null);
        loadData(0, 'silent');
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        GlobalLoading.hide();
      }
    },
    [loadData, t],
  );

  const handleDeleteCategory = useCallback(
    (cat: CategoryResponse) => {
      useAlertStore.getState().showAlert({
        title: t('menu_manage.delete_category_title'),
        content: t('menu_manage.delete_category_confirm', { name: cat.name }),
        buttons: [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('common.delete'),
            style: 'destructive',
            onPress: async () => {
              GlobalLoading.show(t('menu_manage.deleting_category'));
              try {
                await adminApi.deleteCategory(cat.id);
                toast.success(t('menu_manage.category_deleted'));
                loadData(0, 'silent');
              } catch (error) {
                toast.error(normalizeApiError(error).message);
              } finally {
                GlobalLoading.hide();
              }
            },
          },
        ],
      });
    },
    [loadData, t],
  );

  const handleEditItem = useCallback((entry: MenuItemResponse) => {
    setEditingItem(entry);
    setShowItemSheet(true);
  }, []);

  const renderMenuItem = useCallback(
    ({ item }: { item: MenuItemResponse }) => (
      <MenuManageItemRow
        item={item}
        isUpdatingStatus={updatingStatusId === item.id}
        canManageCrud={canManageCrud}
        onToggleStatus={handleToggleItemStatus}
        onEdit={handleEditItem}
        onDelete={handleDeleteItem}
        styles={styles}
      />
    ),
    [
      canManageCrud,
      handleDeleteItem,
      handleEditItem,
      handleToggleItemStatus,
      styles,
      updatingStatusId,
    ],
  );

  const renderCategoryItem = useCallback(
    ({ item }: { item: CategoryResponse }) => (
      <View style={styles.cardWrapper}>
        <View style={styles.catCard}>
          <View style={styles.catRowBetween}>
            <View style={styles.catInfo}>
              <AppText variant="h3" numberOfLines={1}>
                {item.name}
              </AppText>
              <AppText variant="caption" color="secondary">
                {t('floors.sort_order_value', { order: item.sortOrder })}
              </AppText>
            </View>
            <AppTag
              label={item.active ? t('admin.active') : t('admin.inactive')}
              tone={item.active ? 'success' : 'neutral'}
              variant="soft"
              size="sm"
            />
          </View>
          <View style={styles.cardActionsRow}>
            <AppTag
              label={t('menu_manage.edit_item_short')}
              tone="primary"
              variant="soft"
              size="sm"
              onPress={() => {
                setEditingCat(item);
                setShowCatSheet(true);
              }}
            />
            <AppTag
              label={t('common.delete')}
              tone="error"
              variant="soft"
              size="sm"
              onPress={() => handleDeleteCategory(item)}
            />
          </View>
        </View>
      </View>
    ),
    [handleDeleteCategory, styles, t],
  );

  const keyExtractor = useCallback((item: { id: number }) => String(item.id), []);
  const getItemType = useCallback((item: MenuItemResponse) => item.status, []);
  const getCategoryItemType = useCallback(() => 'category', []);

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader
          title={t('menu_manage.title')}
          subtitle={
            canManageCrud ? t('menu_manage.subtitle_admin') : t('menu_manage.subtitle_chef')
          }
          rightComponent={
            canManageCrud ? (
              <AppTag
                label={
                  activeTab === 'ITEMS'
                    ? t('menu_manage.add_item_short')
                    : t('menu_manage.add_category_short')
                }
                tone="primary"
                variant="solid"
                size={isTablet ? 'md' : 'sm'}
                onPress={() => {
                  if (activeTab === 'ITEMS') {
                    setEditingItem(null);
                    setShowItemSheet(true);
                  } else {
                    setEditingCat(null);
                    setShowCatSheet(true);
                  }
                }}
              />
            ) : undefined
          }
        />

        <View style={styles.controlsWrap}>
          {canManageCrud ? (
            <View style={styles.tabsRow}>
              {(
                [
                  { key: 'ITEMS', label: t('menu_manage.tab_items') },
                  { key: 'CATEGORIES', label: t('menu_manage.tab_categories') },
                ] as const
              ).map(tab => {
                const active = activeTab === tab.key;
                return (
                  <AppPress
                    key={tab.key}
                    disableAnimation
                    onPress={() => setActiveTab(tab.key)}
                    style={[styles.tabBtn, active && styles.tabBtnActive]}>
                    <AppText
                      variant="bodySm"
                      weight={active ? 'bold' : 'semibold'}
                      color={active ? 'inverted' : undefined}>
                      {tab.label}
                    </AppText>
                  </AppPress>
                );
              })}
            </View>
          ) : null}

          {activeTab === 'ITEMS' ? (
            <>
              <AppInputSearch
                value={keyword}
                onChangeText={setKeyword}
                placeholder={t('guest.search_menu_placeholder')}
              />

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}>
                <AppTag
                  label={t('guest.filter_all')}
                  tone="primary"
                  variant="soft"
                  size="sm"
                  selected={statusFilter === undefined}
                  onPress={() => setStatusFilter(undefined)}
                />
                <AppTag
                  label={t('menu_manage.in_stock_short')}
                  tone="success"
                  variant="soft"
                  size="sm"
                  selected={statusFilter === 'AVAILABLE'}
                  onPress={() => setStatusFilter('AVAILABLE')}
                />
                <AppTag
                  label={t('menu_manage.out_stock_short')}
                  tone="error"
                  variant="soft"
                  size="sm"
                  selected={statusFilter === 'SOLD_OUT'}
                  onPress={() => setStatusFilter('SOLD_OUT')}
                />
                {categories.map(cat => (
                  <AppTag
                    key={cat.id}
                    label={cat.name}
                    tone="primary"
                    variant="outline"
                    size="sm"
                    selected={selectedCategoryId === cat.id}
                    onPress={() =>
                      setSelectedCategoryId(prev => (prev === cat.id ? undefined : cat.id))
                    }
                  />
                ))}
              </ScrollView>
            </>
          ) : null}
        </View>

        {activeTab === 'ITEMS' ? (
          <FlashList
            data={items}
            numColumns={numColumns}
            key={`mm-items-${numColumns}`}
            keyExtractor={keyExtractor}
            renderItem={renderMenuItem}
            getItemType={getItemType}
            extraData={updatingStatusId}
            maintainVisibleContentPosition={{ disabled: true }}
            drawDistance={600}
            scrollEventThrottle={8}
            contentContainerStyle={styles.listContent}
            onEndReached={() => {
              if (!isLoading && !isRefreshing && !isLoadingMore && !isLast) {
                loadData(page + 1, 'more');
              }
            }}
            onEndReachedThreshold={0.35}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={() => loadData(0, 'refresh')}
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
                  onAction={() => loadData(0, 'refresh')}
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
        ) : (
          <FlashList
            data={categories}
            numColumns={numColumns}
            key={`mm-cats-${numColumns}`}
            keyExtractor={keyExtractor}
            renderItem={renderCategoryItem}
            getItemType={getCategoryItemType}
            maintainVisibleContentPosition={FLASHLIST_STABLE_CONFIG}
            drawDistance={600}
            scrollEventThrottle={8}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={() => loadData(0, 'refresh')}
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
                  title={t('menu_manage.empty_categories_title')}
                  description={t('menu_manage.empty_categories_desc')}
                  actionLabel={t('guest.reload')}
                  onAction={() => loadData(0, 'refresh')}
                />
              )
            }
          />
        )}

        <MenuFormSheet
          visible={showItemSheet}
          editingItem={editingItem}
          categories={categories}
          onClose={() => setShowItemSheet(false)}
          onSubmit={handleSubmitItem}
          styles={styles}
        />

        <CategoryFormSheet
          visible={showCatSheet}
          editingCategory={editingCat}
          defaultSortOrder={categories.length + 1}
          onClose={() => setShowCatSheet(false)}
          onSubmit={handleSubmitCategory}
          styles={styles}
        />
      </View>
    </AppScreen>
  );
};

export default memo(MenuManagementScreen);
