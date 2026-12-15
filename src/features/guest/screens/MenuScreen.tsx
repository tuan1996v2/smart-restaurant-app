import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppPress from '@/components/ui/appPress/AppPress';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import AppInputSearch from '@/components/ui/appTextInput/AppInputSearch';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import { toast } from '@/components/ui/alert/useAlertStore';
import { useStyles } from '@/theme/useStyles';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { formatCurrency } from '@/utils/formatters';
import { normalizeApiError } from '@/api/apiClient';
import type { CategoryResponse, MenuItemResponse } from '@/api/types';
import NavigationService from '@/navigation/NavigationService';
import { guestApi } from '../api/guestApi';
import { useGuestOrderStore } from '../store/useGuestOrderStore';
import { createMenuStyles } from './MenuScreen.styles';

const PAGE_SIZE = 20;

interface MenuItemCardProps {
  item: MenuItemResponse;
  quantity: number;
  onAdd: (item: MenuItemResponse) => void;
  onDecrease: (menuItemId: number) => void;
  styles: ReturnType<typeof createMenuStyles>;
}

const MenuItemCard = memo<MenuItemCardProps>(({ item, quantity, onAdd, onDecrease, styles }) => {
  const isSoldOut = item.status === 'SOLD_OUT';

  return (
    <View style={[styles.itemCard, isSoldOut && styles.itemCardSoldOut]}>
      <View style={styles.itemTopRow}>
        <View style={styles.itemInfo}>
          <AppText variant="caption" color="secondary">
            {item.categoryName} • {item.code}
          </AppText>
          <AppText variant="h3" numberOfLines={2}>
            {item.name}
          </AppText>
          {item.description ? (
            <AppText variant="bodySm" color="secondary" numberOfLines={2}>
              {item.description}
            </AppText>
          ) : null}
        </View>
        <AppTag
          label={item.statusLabel}
          tone={isSoldOut ? 'error' : 'success'}
          variant="soft"
          size="sm"
        />
      </View>

      <View style={styles.itemBottomRow}>
        <AppText variant="h3" color="primary">
          {formatCurrency(item.price)}
        </AppText>

        <View style={styles.qtyControl}>
          {quantity > 0 ? (
            <>
              <AppPress
                disableAnimation
                onPress={() => onDecrease(item.id)}
                style={styles.qtyButton}>
                <AppText variant="h3" color="primary">
                  -
                </AppText>
              </AppPress>
              <AppText variant="body" weight="bold">
                {quantity}
              </AppText>
            </>
          ) : null}

          <AppPress
            disableAnimation
            disabled={isSoldOut}
            onPress={() => onAdd(item)}
            style={[styles.qtyButton, isSoldOut && styles.qtyButtonDisabled]}>
            <AppText variant="h3" color={isSoldOut ? 'muted' : 'primary'}>
              +
            </AppText>
          </AppPress>
        </View>
      </View>
    </View>
  );
});

const MenuScreen: React.FC = () => {
  const { t } = useTranslation();
  const styles = useStyles(createMenuStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];

  const selectedTable = useGuestOrderStore(state => state.selectedTable);
  const activeOrderId = useGuestOrderStore(state => state.activeOrderId);
  const cartItems = useGuestOrderStore(state => state.cartItems);
  const addToCart = useGuestOrderStore(state => state.addToCart);
  const updateQuantity = useGuestOrderStore(state => state.updateQuantity);

  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | undefined>(undefined);
  const [keyword, setKeyword] = useState('');
  const [items, setItems] = useState<MenuItemResponse[]>([]);
  const [page, setPage] = useState(0);
  const [isLast, setIsLast] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const quantityMap = useMemo(() => {
    const map = new Map<number, number>();
    cartItems.forEach(entry => map.set(entry.menuItem.id, entry.quantity));
    return map;
  }, [cartItems]);

  const cartSummary = useMemo(
    () =>
      cartItems.reduce(
        (acc, entry) => {
          acc.count += entry.quantity;
          acc.total += entry.menuItem.price * entry.quantity;
          return acc;
        },
        { count: 0, total: 0 },
      ),
    [cartItems],
  );

  useEffect(() => {
    guestApi
      .getCategories()
      .then(setCategories)
      .catch(error => {
        toast.error(normalizeApiError(error).message);
      });
  }, []);

  const fetchMenu = useCallback(
    async (nextPage: number, modeType: 'initial' | 'refresh' | 'more') => {
      if (modeType === 'initial') setIsLoading(true);
      if (modeType === 'refresh') setIsRefreshing(true);
      if (modeType === 'more') setIsLoadingMore(true);

      try {
        const result = await guestApi.searchMenuItems({
          keyword: keyword.trim() || undefined,
          categoryId: selectedCategoryId,
          page: nextPage,
          size: PAGE_SIZE,
        });
        setItems(prev => (nextPage === 0 ? result.content : [...prev, ...result.content]));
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
    [keyword, selectedCategoryId],
  );

  useEffect(() => {
    fetchMenu(0, 'initial');
  }, [fetchMenu]);

  const handleRefresh = useCallback(() => {
    fetchMenu(0, 'refresh');
  }, [fetchMenu]);

  const handleLoadMore = useCallback(() => {
    if (isLoading || isRefreshing || isLoadingMore || isLast) return;
    fetchMenu(page + 1, 'more');
  }, [fetchMenu, isLast, isLoading, isLoadingMore, isRefreshing, page]);

  const handleDecrease = useCallback(
    (menuItemId: number) => {
      updateQuantity(menuItemId, -1);
    },
    [updateQuantity],
  );

  const handleOpenActiveOrder = useCallback(() => {
    if (!activeOrderId) return;
    NavigationService.navigate('OrderDetailScreen', { orderId: activeOrderId });
  }, [activeOrderId]);

  const handleOpenCart = useCallback(() => {
    NavigationService.navigate('CartScreen');
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: MenuItemResponse }) => (
      <MenuItemCard
        item={item}
        quantity={quantityMap.get(item.id) ?? 0}
        onAdd={addToCart}
        onDecrease={handleDecrease}
        styles={styles}
      />
    ),
    [addToCart, handleDecrease, quantityMap, styles],
  );

  const keyExtractor = useCallback((item: MenuItemResponse) => String(item.id), []);

  const headerSubtitle = selectedTable
    ? `${selectedTable.name} (${selectedTable.area})`
    : t('guest.no_table_selected');

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader
          title={t('guest.menu_title')}
          subtitle={headerSubtitle}
          rightComponent={
            activeOrderId ? (
              <AppTag
                label={t('guest.view_order_short')}
                tone="primary"
                variant="soft"
                size="sm"
                onPress={handleOpenActiveOrder}
              />
            ) : undefined
          }
        />

        <View style={styles.filterHeader}>
          <AppInputSearch
            value={keyword}
            onChangeText={setKeyword}
            placeholder={t('guest.search_menu_placeholder')}
          />

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryRow}>
            <AppTag
              label={t('guest.filter_all')}
              size="sm"
              variant="soft"
              tone="primary"
              selected={selectedCategoryId === undefined}
              onPress={() => setSelectedCategoryId(undefined)}
            />
            {categories.map(category => (
              <AppTag
                key={category.id}
                label={category.name}
                size="sm"
                variant="soft"
                tone="primary"
                selected={selectedCategoryId === category.id}
                onPress={() => setSelectedCategoryId(category.id)}
              />
            ))}
          </ScrollView>
        </View>

        <FlashList
          data={items}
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

        {cartSummary.count > 0 ? (
          <View style={styles.footerBar}>
            <View style={styles.footerSummary}>
              <AppText variant="caption" color="secondary">
                {t('guest.cart_count', { count: cartSummary.count })}
              </AppText>
              <AppText variant="h3" color="primary">
                {formatCurrency(cartSummary.total)}
              </AppText>
            </View>
            <AppButton
              title={t('guest.open_cart')}
              size="md"
              onPress={handleOpenCart}
              style={styles.cartButton}
            />
          </View>
        ) : null}
      </View>
    </AppScreen>
  );
};

export default memo(MenuScreen);
