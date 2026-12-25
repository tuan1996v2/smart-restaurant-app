import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, View } from 'react-native';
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
import type { IngredientRequest, IngredientResponse } from '@/api/types';
import { FLASHLIST_STABLE_CONFIG } from '@/features/guest/utils/snapshotEquality';
import { inventoryApi } from '../api/inventoryApi';
import IngredientCard from '../components/IngredientCard';
import AdjustStockSheet from '../components/AdjustStockSheet';
import IngredientFormSheet from '../components/IngredientFormSheet';
import { createInventoryStyles } from './InventoryScreen.styles';

type InventoryTab = 'ALL' | 'LOW_STOCK';

const isSameIngredientList = (a: IngredientResponse[], b: IngredientResponse[]): boolean => {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (
      a[i].id !== b[i].id ||
      a[i].name !== b[i].name ||
      a[i].quantity !== b[i].quantity ||
      a[i].minThreshold !== b[i].minThreshold ||
      a[i].costPrice !== b[i].costPrice ||
      a[i].lowStock !== b[i].lowStock ||
      a[i].unit !== b[i].unit
    ) {
      return false;
    }
  }
  return true;
};

const InventoryScreen: React.FC = () => {
  const { t } = useTranslation();
  const styles = useStyles(createInventoryStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const { width, isTablet } = useResponsive();
  const numColumns = width >= 720 ? 2 : 1;

  const userRole = useAuthStore(state => state.user?.role);
  const canManageCrud = userRole === 'ADMIN' || userRole === 'MANAGER';

  const [activeTab, setActiveTab] = useState<InventoryTab>('ALL');
  const [keyword, setKeyword] = useState('');
  const [allItems, setAllItems] = useState<IngredientResponse[]>([]);
  const [lowStockItems, setLowStockItems] = useState<IngredientResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [adjustingItem, setAdjustingItem] = useState<IngredientResponse | null>(null);
  const [showFormSheet, setShowFormSheet] = useState(false);
  const [editingItem, setEditingItem] = useState<IngredientResponse | null>(null);
  const hasLoadedRef = useRef(false);

  const loadInventory = useCallback(
    async (fetchMode: 'initial' | 'refresh' | 'silent' = 'initial') => {
      if (fetchMode === 'initial') setIsLoading(true);
      if (fetchMode === 'refresh') setIsRefreshing(true);

      try {
        const [allRes, lowRes] = await Promise.all([
          inventoryApi.getAll(),
          inventoryApi.getLowStock(),
        ]);
        hasLoadedRef.current = true;
        setAllItems(prev => (isSameIngredientList(prev, allRes) ? prev : allRes));
        setLowStockItems(prev => (isSameIngredientList(prev, lowRes) ? prev : lowRes));
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [],
  );

  useFocusEffect(
    useCallback(() => {
      loadInventory(hasLoadedRef.current ? 'silent' : 'initial');
    }, [loadInventory]),
  );

  const filteredItems = useMemo(() => {
    const source = activeTab === 'LOW_STOCK' ? lowStockItems : allItems;
    const q = keyword.trim().toLowerCase();
    if (!q) return source;
    return source.filter(
      entry => entry.name.toLowerCase().includes(q) || entry.code.toLowerCase().includes(q),
    );
  }, [activeTab, allItems, keyword, lowStockItems]);

  const handleAdjustStock = useCallback(
    async (id: number, delta: number, reason?: string) => {
      GlobalLoading.show(t('inventory.adjusting'));
      try {
        await inventoryApi.adjust(id, { delta, reason });
        toast.success(t('inventory.adjusted_success'));
        setAdjustingItem(null);
        loadInventory('silent');
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        GlobalLoading.hide();
      }
    },
    [loadInventory, t],
  );

  const handleSubmitForm = useCallback(
    async (payload: IngredientRequest, editingId?: number) => {
      GlobalLoading.show(t('inventory.saving'));
      try {
        if (editingId) {
          await inventoryApi.update(editingId, payload);
          toast.success(t('inventory.updated_success'));
        } else {
          await inventoryApi.create(payload);
          toast.success(t('inventory.created_success'));
        }
        setShowFormSheet(false);
        setEditingItem(null);
        loadInventory('silent');
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        GlobalLoading.hide();
      }
    },
    [loadInventory, t],
  );

  const handleDeleteIngredient = useCallback(
    (item: IngredientResponse) => {
      useAlertStore.getState().showAlert({
        title: t('inventory.delete_title'),
        content: t('inventory.delete_confirm', { name: item.name }),
        buttons: [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('common.delete'),
            style: 'destructive',
            onPress: async () => {
              GlobalLoading.show(t('inventory.deleting'));
              try {
                await inventoryApi.delete(item.id);
                toast.success(t('inventory.deleted_success'));
                loadInventory('silent');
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
    [loadInventory, t],
  );

  const handleEditIngredient = useCallback((entry: IngredientResponse) => {
    setEditingItem(entry);
    setShowFormSheet(true);
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: IngredientResponse }) => (
      <IngredientCard
        item={item}
        canManageCrud={canManageCrud}
        onAdjust={setAdjustingItem}
        onEdit={handleEditIngredient}
        onDelete={handleDeleteIngredient}
        styles={styles}
      />
    ),
    [canManageCrud, handleDeleteIngredient, handleEditIngredient, styles],
  );

  const keyExtractor = useCallback((item: IngredientResponse) => String(item.id), []);
  const getItemType = useCallback(
    (item: IngredientResponse) => (item.lowStock ? 'low' : 'normal'),
    [],
  );

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader
          title={t('inventory.title')}
          subtitle={t('inventory.subtitle')}
          rightComponent={
            canManageCrud ? (
              <AppTag
                label={t('inventory.add_short')}
                tone="primary"
                variant="solid"
                size={isTablet ? 'md' : 'sm'}
                onPress={() => {
                  setEditingItem(null);
                  setShowFormSheet(true);
                }}
              />
            ) : undefined
          }
        />

        <View style={styles.controlsWrap}>
          <View style={styles.tabsRow}>
            <AppPress
              disableAnimation
              onPress={() => setActiveTab('ALL')}
              style={[styles.tabBtn, activeTab === 'ALL' && styles.tabBtnActive]}>
              <AppText
                variant="bodySm"
                weight={activeTab === 'ALL' ? 'bold' : 'semibold'}
                color={activeTab === 'ALL' ? 'inverted' : undefined}>
                {t('inventory.tab_all', { count: allItems.length })}
              </AppText>
            </AppPress>

            <AppPress
              disableAnimation
              onPress={() => setActiveTab('LOW_STOCK')}
              style={[styles.tabBtn, activeTab === 'LOW_STOCK' && styles.tabBtnAlertActive]}>
              <AppText
                variant="bodySm"
                weight={activeTab === 'LOW_STOCK' ? 'bold' : 'semibold'}
                color={
                  activeTab === 'LOW_STOCK'
                    ? 'inverted'
                    : lowStockItems.length > 0
                    ? 'error'
                    : undefined
                }>
                {t('inventory.tab_low_stock', { count: lowStockItems.length })}
              </AppText>
            </AppPress>
          </View>

          <AppInputSearch
            value={keyword}
            onChangeText={setKeyword}
            placeholder={t('inventory.search_placeholder')}
          />
        </View>

        <FlashList
          data={filteredItems}
          numColumns={numColumns}
          key={`inv-${numColumns}`}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          getItemType={getItemType}
          maintainVisibleContentPosition={FLASHLIST_STABLE_CONFIG}
          drawDistance={600}
          scrollEventThrottle={8}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => loadInventory('refresh')}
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
                title={
                  activeTab === 'LOW_STOCK'
                    ? t('inventory.empty_low_stock_title')
                    : t('inventory.empty_title')
                }
                description={
                  activeTab === 'LOW_STOCK'
                    ? t('inventory.empty_low_stock_desc')
                    : t('inventory.empty_desc')
                }
                actionLabel={t('guest.reload')}
                onAction={() => loadInventory('refresh')}
              />
            )
          }
        />

        <AdjustStockSheet
          visible={Boolean(adjustingItem)}
          ingredient={adjustingItem}
          onClose={() => setAdjustingItem(null)}
          onSubmit={handleAdjustStock}
          styles={styles}
        />

        <IngredientFormSheet
          visible={showFormSheet}
          editingIngredient={editingItem}
          onClose={() => setShowFormSheet(false)}
          onSubmit={handleSubmitForm}
          styles={styles}
        />
      </View>
    </AppScreen>
  );
};

export default memo(InventoryScreen);
