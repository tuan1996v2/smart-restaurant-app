import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { LinearGradient } from 'expo-linear-gradient';
import type { StaticScreenProps } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppPress from '@/components/ui/appPress/AppPress';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import AppInputSearch from '@/components/ui/appTextInput/AppInputSearch';
import DishThumbnail from '../components/DishThumbnail';
import BoundTableBanner from '../components/BoundTableBanner';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import { toast } from '@/components/ui/alert/useAlertStore';
import { GlobalLoading } from '@/store/useLoadingStore';
import { useStyles } from '@/theme/useStyles';
import { useResponsive } from '@/theme/Responsive';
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
const TOP_SCRIM_COLORS = ['rgba(15, 23, 42, 0.45)', 'rgba(15, 23, 42, 0)'] as const;
const LIGHT_GLASS_COLORS = ['rgba(255, 255, 255, 0.54)', 'rgba(248, 250, 252, 0.74)'] as const;
const DARK_GLASS_COLORS = ['rgba(15, 23, 42, 0.50)', 'rgba(15, 23, 42, 0.74)'] as const;

interface MenuItemCardProps {
  item: MenuItemResponse;
  quantity: number;
  isTablet: boolean;
  isDark: boolean;
  addLabel: string;
  onAdd: (item: MenuItemResponse) => void;
  onDecrease: (menuItemId: number) => void;
  styles: ReturnType<typeof createMenuStyles>;
}

const MenuItemCard = memo<MenuItemCardProps>(
  ({ item, quantity, isTablet, isDark, addLabel, onAdd, onDecrease, styles }) => {
    const isSoldOut = item.status === 'SOLD_OUT';

    return (
      <View style={styles.cardWrapper}>
        <View
          style={[
            styles.itemCard,
            !isTablet && styles.itemCardPhone,
            isSoldOut && styles.itemCardSoldOut,
          ]}>
          <DishThumbnail
            imageUrl={item.imageUrl}
            fallbackLabel={`${item.categoryName} • ${item.code}`}
            style={styles.fullBgImage}
          />

          <LinearGradient colors={TOP_SCRIM_COLORS} style={styles.topScrim} pointerEvents="none" />

          <View style={styles.topOverlayRow}>
            <View style={styles.categoryGlassPill}>
              <AppText
                variant="caption"
                weight="semibold"
                numberOfLines={1}
                style={styles.glassOverlayText}>
                {item.categoryName}
              </AppText>
            </View>

            {isSoldOut ? (
              <View style={styles.soldOutGlassPill}>
                <AppText
                  variant="caption"
                  weight="bold"
                  numberOfLines={1}
                  style={styles.glassOverlayText}>
                  {item.statusLabel}
                </AppText>
              </View>
            ) : null}
          </View>

          <View style={[styles.glassPanelOuter, isDark && styles.glassPanelOuterDark]}>
            <LinearGradient
              colors={isDark ? DARK_GLASS_COLORS : LIGHT_GLASS_COLORS}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.glassPanelGradient}>
              <View style={styles.itemTextBlock}>
                <AppText variant="body" weight="bold" numberOfLines={1}>
                  {item.name}
                </AppText>
                {item.description ? (
                  <AppText variant="caption" color="secondary" numberOfLines={1}>
                    {item.description}
                  </AppText>
                ) : null}
              </View>

              <View style={styles.itemBottomRow}>
                <AppText variant="h3" weight="bold" color="primary" style={styles.priceText}>
                  {formatCurrency(item.price)}
                </AppText>

                <View style={styles.actionSlot}>
                  {quantity > 0 ? (
                    <View style={styles.qtyControl}>
                      <AppPress
                        disableAnimation
                        onPress={() => onDecrease(item.id)}
                        style={[styles.qtyButton, isTablet && styles.qtyButtonTablet]}>
                        <AppText variant="h3" color="primary">
                          -
                        </AppText>
                      </AppPress>
                      <AppText variant="bodySm" weight="bold" style={styles.qtyValueText}>
                        {quantity}
                      </AppText>
                      <AppPress
                        disableAnimation
                        disabled={isSoldOut}
                        onPress={() => onAdd(item)}
                        style={[
                          styles.qtyButton,
                          styles.qtyButtonPrimary,
                          isTablet && styles.qtyButtonTablet,
                          isSoldOut && styles.addPillDisabled,
                        ]}>
                        <AppText variant="h3" color="inverted">
                          +
                        </AppText>
                      </AppPress>
                    </View>
                  ) : (
                    <AppPress
                      disableAnimation
                      disabled={isSoldOut}
                      onPress={() => onAdd(item)}
                      style={[
                        styles.addPillButton,
                        isTablet && styles.addPillButtonTablet,
                        isSoldOut && styles.addPillDisabled,
                      ]}>
                      <AppText
                        variant="bodySm"
                        weight="bold"
                        color={isSoldOut ? 'muted' : 'inverted'}>
                        {addLabel}
                      </AppText>
                    </AppPress>
                  )}
                </View>
              </View>
            </LinearGradient>
          </View>
        </View>
      </View>
    );
  },
);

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
  const guestActiveOrderId = useGuestOrderStore(state => state.activeOrderId);
  const guestCartItems = useGuestOrderStore(state => state.cartItems);
  const addGuestCart = useGuestOrderStore(state => state.addToCart);
  const updateGuestQty = useGuestOrderStore(state => state.updateQuantity);
  const setGuestActiveOrderId = useGuestOrderStore(state => state.setActiveOrderId);
  const clearGuestCart = useGuestOrderStore(state => state.clearCart);
  const syncBoundTable = useGuestOrderStore(state => state.syncBoundTable);

  const staffTargetTable = useGuestOrderStore(state => state.staffTargetTable);
  const staffActiveOrderId = useGuestOrderStore(state => state.staffActiveOrderId);
  const staffCartItems = useGuestOrderStore(state => state.staffCartItems);
  const addStaffCart = useGuestOrderStore(state => state.addToStaffCart);
  const updateStaffQty = useGuestOrderStore(state => state.updateStaffQuantity);
  const setStaffActiveOrderId = useGuestOrderStore(state => state.setStaffActiveOrderId);
  const clearStaffCart = useGuestOrderStore(state => state.clearStaffCart);

  const targetTable = staffMode ? staffTargetTable : boundTable;
  const activeOrderId = staffMode ? staffActiveOrderId : guestActiveOrderId;
  const cartItems = staffMode ? staffCartItems : guestCartItems;
  const addToCart = staffMode ? addStaffCart : addGuestCart;
  const updateQuantity = staffMode ? updateStaffQty : updateGuestQty;
  const clearCart = staffMode ? clearStaffCart : clearGuestCart;

  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | undefined>(undefined);
  const [keyword, setKeyword] = useState('');
  const [items, setItems] = useState<MenuItemResponse[]>([]);
  const [page, setPage] = useState(0);
  const [isLast, setIsLast] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isSubmittingQuick, setIsSubmittingQuick] = useState(false);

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
    NavigationService.navigate('OrderDetailScreen', { orderId: activeOrderId, staffMode });
  }, [activeOrderId, staffMode]);

  const handleOpenCart = useCallback(() => {
    NavigationService.navigate('CartScreen', { staffMode });
  }, [staffMode]);

  const handleQuickSubmit = useCallback(async () => {
    if (!targetTable) {
      toast.warning(staffMode ? t('guest.select_table_first') : t('guest.ipad_unbound_toast'));
      return;
    }
    if (targetTable.status === 'LOCKED') {
      toast.error(t('table_detail.locked_banner_title'));
      return;
    }
    if (cartItems.length === 0) return;

    setIsSubmittingQuick(true);
    GlobalLoading.show(t('guest.submitting_order'));
    try {
      let targetOrderId = activeOrderId;

      if (targetOrderId) {
        for (const item of cartItems) {
          const updated = await guestApi.addItemToOrder(targetOrderId, {
            menuItemId: item.menuItem.id,
            quantity: item.quantity,
            note: item.note.trim() || undefined,
          });
          targetOrderId = updated.id;
        }
      } else {
        const created = await guestApi.createOrder({
          tableId: targetTable.id,
          items: cartItems.map(item => ({
            menuItemId: item.menuItem.id,
            quantity: item.quantity,
            note: item.note.trim() || undefined,
          })),
        });
        targetOrderId = created.id;
        if (!staffMode) {
          syncBoundTable({
            ...targetTable,
            status: 'OCCUPIED',
            statusLabel: 'Đang có khách',
            activeOrderId: created.id,
          });
        }
      }

      if (staffMode) {
        setStaffActiveOrderId(targetOrderId);
      } else {
        setGuestActiveOrderId(targetOrderId);
      }
      clearCart();
      toast.success(t('guest.order_submit_success'));
      NavigationService.navigate('OrderDetailScreen', { orderId: targetOrderId, staffMode });
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      setIsSubmittingQuick(false);
      GlobalLoading.hide();
    }
  }, [
    activeOrderId,
    cartItems,
    clearCart,
    setGuestActiveOrderId,
    setStaffActiveOrderId,
    staffMode,
    syncBoundTable,
    t,
    targetTable,
  ]);

  const addLabel = t('guest.add_dish_cta');
  const isDark = mode === 'dark';

  const renderItem = useCallback(
    ({ item }: { item: MenuItemResponse }) => (
      <MenuItemCard
        item={item}
        quantity={quantityMap.get(item.id) ?? 0}
        isTablet={isTablet}
        isDark={isDark}
        addLabel={addLabel}
        onAdd={addToCart}
        onDecrease={handleDecrease}
        styles={styles}
      />
    ),
    [addLabel, addToCart, handleDecrease, isDark, isTablet, quantityMap, styles],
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

        {!staffMode && boundTable ? <BoundTableBanner table={boundTable} compact /> : null}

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

            <View style={styles.cartSidebar}>
              <View style={styles.cartSidebarHeader}>
                <View>
                  <AppText variant="h2">{t('guest.cart_title')}</AppText>
                  <AppText variant="caption" color="secondary">
                    {t('guest.cart_count', { count: cartSummary.count })}
                  </AppText>
                </View>
                {cartItems.length > 0 ? (
                  <AppTag
                    label={t('guest.clear_cart')}
                    tone="error"
                    variant="soft"
                    size="sm"
                    onPress={clearCart}
                  />
                ) : null}
              </View>

              <ScrollView
                style={styles.cartSidebarScroll}
                contentContainerStyle={styles.cartSidebarList}
                showsVerticalScrollIndicator={false}>
                {cartItems.length === 0 ? (
                  <AppText variant="body" color="secondary">
                    {t('guest.empty_cart_desc')}
                  </AppText>
                ) : (
                  cartItems.map(entry => (
                    <View key={entry.menuItem.id} style={styles.cartSidebarItem}>
                      <View style={styles.cartSidebarItemHeader}>
                        <DishThumbnail
                          imageUrl={entry.menuItem.imageUrl}
                          fallbackLabel={entry.menuItem.code}
                          compact
                          style={styles.cartSidebarThumb}
                        />
                        <View style={styles.cartSidebarInfo}>
                          <AppText variant="body" weight="semibold" numberOfLines={2}>
                            {entry.menuItem.name}
                          </AppText>
                          <AppText variant="caption" color="secondary">
                            {formatCurrency(entry.menuItem.price)}
                          </AppText>
                        </View>
                      </View>
                      <View style={styles.cartSidebarRow}>
                        <AppText variant="body" weight="bold" color="primary">
                          {formatCurrency(entry.menuItem.price * entry.quantity)}
                        </AppText>
                        <View style={styles.qtyControl}>
                          <AppPress
                            onPress={() => handleDecrease(entry.menuItem.id)}
                            style={styles.qtyButton}>
                            <AppText variant="h3" color="primary">
                              -
                            </AppText>
                          </AppPress>
                          <AppText variant="body" weight="bold">
                            {entry.quantity}
                          </AppText>
                          <AppPress
                            onPress={() => addToCart(entry.menuItem)}
                            style={[styles.qtyButton, styles.qtyButtonPrimary]}>
                            <AppText variant="h3" color="inverted">
                              +
                            </AppText>
                          </AppPress>
                        </View>
                      </View>
                    </View>
                  ))
                )}
              </ScrollView>

              <View style={styles.cartSidebarFooter}>
                <View style={styles.cartSidebarRow}>
                  <AppText variant="body" color="secondary">
                    {t('guest.subtotal_label')}
                  </AppText>
                  <AppText variant="h2" color="primary">
                    {formatCurrency(cartSummary.total)}
                  </AppText>
                </View>
                <AppButton
                  title={activeOrderId ? t('guest.add_more_items') : t('guest.place_order')}
                  size="lg"
                  loading={isSubmittingQuick}
                  disabled={cartItems.length === 0 || isSubmittingQuick}
                  onPress={handleQuickSubmit}
                />
                <AppButton
                  title={t('guest.cart_notes_cta')}
                  size="md"
                  color={theme.info}
                  disabled={cartItems.length === 0}
                  onPress={handleOpenCart}
                />
              </View>
            </View>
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

            {cartSummary.count > 0 ? (
              <View style={styles.footerBar}>
                <View style={styles.footerInner}>
                  <View style={styles.footerSummary}>
                    <AppText variant="bodySm" color="secondary">
                      {t('guest.cart_count', { count: cartSummary.count })}
                    </AppText>
                    <AppText variant="h2" color="primary">
                      {formatCurrency(cartSummary.total)}
                    </AppText>
                  </View>
                  <AppButton
                    title={t('guest.open_cart')}
                    size={isTablet ? 'lg' : 'md'}
                    onPress={handleOpenCart}
                    style={styles.cartButton}
                  />
                </View>
              </View>
            ) : null}
          </>
        )}
      </View>
    </AppScreen>
  );
};

export default memo(MenuScreen);
