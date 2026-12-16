import React, { memo, useCallback, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import type { StaticScreenProps } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppPress from '@/components/ui/appPress/AppPress';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTextInput from '@/components/ui/appTextInput/AppTextInput';
import DishThumbnail from '../components/DishThumbnail';
import BoundTableBanner from '../components/BoundTableBanner';
import AppTag from '@/components/ui/appTag/AppTag';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import { toast } from '@/components/ui/alert/useAlertStore';
import { GlobalLoading } from '@/store/useLoadingStore';
import { useStyles } from '@/theme/useStyles';
import { useResponsive } from '@/theme/Responsive';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { formatCurrency } from '@/utils/formatters';
import { normalizeApiError } from '@/api/apiClient';
import NavigationService from '@/navigation/NavigationService';
import { guestApi } from '../api/guestApi';
import { useGuestOrderStore } from '../store/useGuestOrderStore';
import { createCartStyles } from './CartScreen.styles';

type Props = {
  route?: StaticScreenProps<{ staffMode?: boolean } | undefined>['route'];
};

const CartScreen: React.FC<Props> = ({ route }) => {
  const staffMode = Boolean(route?.params?.staffMode);
  const { t } = useTranslation();
  const styles = useStyles(createCartStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const { isTablet, isTabletLandscape } = useResponsive();

  const boundTable = useGuestOrderStore(state => state.boundTable);
  const guestActiveOrderId = useGuestOrderStore(state => state.activeOrderId);
  const guestCartItems = useGuestOrderStore(state => state.cartItems);
  const updateGuestQty = useGuestOrderStore(state => state.updateQuantity);
  const updateGuestNote = useGuestOrderStore(state => state.updateNote);
  const removeGuestCart = useGuestOrderStore(state => state.removeFromCart);
  const setGuestActiveOrderId = useGuestOrderStore(state => state.setActiveOrderId);
  const clearGuestCart = useGuestOrderStore(state => state.clearCart);
  const syncBoundTable = useGuestOrderStore(state => state.syncBoundTable);

  const staffTargetTable = useGuestOrderStore(state => state.staffTargetTable);
  const staffActiveOrderId = useGuestOrderStore(state => state.staffActiveOrderId);
  const staffCartItems = useGuestOrderStore(state => state.staffCartItems);
  const updateStaffQty = useGuestOrderStore(state => state.updateStaffQuantity);
  const updateStaffNote = useGuestOrderStore(state => state.updateStaffNote);
  const removeStaffCart = useGuestOrderStore(state => state.removeFromStaffCart);
  const setStaffActiveOrderId = useGuestOrderStore(state => state.setStaffActiveOrderId);
  const clearStaffCart = useGuestOrderStore(state => state.clearStaffCart);

  const targetTable = staffMode ? staffTargetTable : boundTable;
  const activeOrderId = staffMode ? staffActiveOrderId : guestActiveOrderId;
  const cartItems = staffMode ? staffCartItems : guestCartItems;
  const updateQuantity = staffMode ? updateStaffQty : updateGuestQty;
  const updateNote = staffMode ? updateStaffNote : updateGuestNote;
  const removeFromCart = staffMode ? removeStaffCart : removeGuestCart;
  const clearCart = staffMode ? clearStaffCart : clearGuestCart;

  const [isSubmitting, setIsSubmitting] = useState(false);

  const subtotal = useMemo(
    () => cartItems.reduce((sum, entry) => sum + entry.menuItem.price * entry.quantity, 0),
    [cartItems],
  );

  const totalCount = useMemo(
    () => cartItems.reduce((sum, entry) => sum + entry.quantity, 0),
    [cartItems],
  );

  const handleSubmitOrder = useCallback(async () => {
    if (!targetTable) {
      toast.warning(staffMode ? t('guest.select_table_first') : t('guest.ipad_unbound_toast'));
      return;
    }
    if (targetTable.status === 'LOCKED') {
      toast.error(t('table_detail.locked_banner_title'));
      return;
    }
    if (cartItems.length === 0) return;

    setIsSubmitting(true);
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
      NavigationService.replace('OrderDetailScreen', { orderId: targetOrderId, staffMode });
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      setIsSubmitting(false);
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

  const tableBannerNode = (
    <View style={styles.tableBanner}>
      <View style={styles.tableBannerInfo}>
        <AppText variant="caption" color="secondary">
          {activeOrderId
            ? t('guest.adding_to_order', { id: activeOrderId })
            : t('guest.new_order_for')}
        </AppText>
        <AppText variant={isTablet ? 'h3' : 'body'} weight="bold">
          {targetTable ? `${targetTable.name} • ${targetTable.area}` : t('guest.no_table_selected')}
        </AppText>
      </View>
      {staffMode ? (
        <AppTag
          label={t('guest.change_table')}
          size={isTablet ? 'md' : 'sm'}
          variant="outline"
          tone="primary"
          onPress={() => NavigationService.navigate('TableSelectionScreen')}
        />
      ) : null}
    </View>
  );

  const cartItemsNodes = cartItems.map(entry => (
    <View
      key={entry.menuItem.id}
      style={[
        styles.cartCard,
        isTabletLandscape && cartItems.length > 1 && styles.landscapeCartCard,
      ]}>
      <View style={styles.cartTopRow}>
        <DishThumbnail
          imageUrl={entry.menuItem.imageUrl}
          fallbackLabel={entry.menuItem.code}
          compact
          style={[styles.cartThumb, !isTablet && styles.cartThumbPhone]}
        />
        <View style={styles.cartTitleWrap}>
          <AppText variant={isTablet ? 'h2' : 'h3'} numberOfLines={2}>
            {entry.menuItem.name}
          </AppText>
          <AppText variant={isTablet ? 'body' : 'bodySm'} color="secondary">
            {formatCurrency(entry.menuItem.price)} x {entry.quantity}
          </AppText>
        </View>
        <AppTag
          label={t('guest.remove_item')}
          size={isTablet ? 'md' : 'sm'}
          variant="soft"
          tone="error"
          onPress={() => removeFromCart(entry.menuItem.id)}
        />
      </View>

      <View style={styles.qtyRow}>
        <AppText variant={isTablet ? 'h3' : 'body'} weight="bold" color="primary">
          {formatCurrency(entry.menuItem.price * entry.quantity)}
        </AppText>
        <View style={styles.qtyControl}>
          <AppPress
            disableAnimation
            onPress={() => updateQuantity(entry.menuItem.id, -1)}
            style={[styles.qtyButton, isTablet && styles.qtyButtonTablet]}>
            <AppText variant="h2" color="primary">
              -
            </AppText>
          </AppPress>
          <AppText variant={isTablet ? 'h3' : 'body'} weight="bold">
            {entry.quantity}
          </AppText>
          <AppPress
            disableAnimation
            onPress={() => updateQuantity(entry.menuItem.id, 1)}
            style={[styles.qtyButton, isTablet && styles.qtyButtonTablet]}>
            <AppText variant="h2" color="primary">
              +
            </AppText>
          </AppPress>
        </View>
      </View>

      <AppTextInput
        label={t('guest.item_note_label')}
        value={entry.note}
        onChangeText={text => updateNote(entry.menuItem.id, text)}
        placeholder={t('guest.item_note_placeholder')}
        containerStyle={styles.noteContainer}
      />
    </View>
  ));

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader title={t('guest.cart_title')} subtitle={targetTable?.name} />

        {!staffMode && boundTable ? <BoundTableBanner table={boundTable} compact /> : null}

        {cartItems.length === 0 ? (
          <EmptyState
            title={t('guest.empty_cart_title')}
            description={t('guest.empty_cart_desc')}
            actionLabel={t('guest.back_to_menu')}
            onAction={() => NavigationService.back()}
          />
        ) : isTabletLandscape ? (
          <View style={styles.landscapeShell}>
            <View style={styles.landscapeLeft}>
              <ScrollView
                contentContainerStyle={styles.landscapeListContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}>
                <View style={styles.landscapeCartGrid}>{cartItemsNodes}</View>
              </ScrollView>
            </View>

            <View style={styles.landscapeSummaryPanel}>
              <View style={styles.landscapeSummaryTop}>
                {tableBannerNode}
                <View style={styles.divider} />
                <View style={styles.totalRow}>
                  <AppText variant="body" color="secondary">
                    {t('guest.cart_count', { count: totalCount })}
                  </AppText>
                  <AppText variant="body" weight="semibold">
                    {totalCount}
                  </AppText>
                </View>
                <View style={styles.totalRow}>
                  <AppText variant="h3" color="secondary">
                    {t('guest.subtotal_label')}
                  </AppText>
                  <AppText variant="h1" color="primary">
                    {formatCurrency(subtotal)}
                  </AppText>
                </View>
              </View>

              <View style={styles.landscapeSummaryActions}>
                <AppButton
                  title={activeOrderId ? t('guest.add_more_items') : t('guest.place_order')}
                  size="lg"
                  loading={isSubmitting}
                  disabled={isSubmitting}
                  onPress={handleSubmitOrder}
                />
                <AppButton
                  title={t('table_detail.add_more_to_cart')}
                  size="md"
                  color={theme.info}
                  onPress={() => NavigationService.back()}
                />
              </View>
            </View>
          </View>
        ) : (
          <>
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              {tableBannerNode}
              {cartItemsNodes}
            </ScrollView>

            <View style={styles.footerBar}>
              <View style={styles.footerInner}>
                <View style={styles.totalRow}>
                  <AppText variant={isTablet ? 'h3' : 'body'} color="secondary">
                    {t('guest.subtotal_label')}
                  </AppText>
                  <AppText variant="h2" color="primary">
                    {formatCurrency(subtotal)}
                  </AppText>
                </View>
                <AppButton
                  title={activeOrderId ? t('guest.add_more_items') : t('guest.place_order')}
                  size={isTablet ? 'lg' : 'md'}
                  loading={isSubmitting}
                  disabled={isSubmitting}
                  onPress={handleSubmitOrder}
                />
              </View>
            </View>
          </>
        )}
      </View>
    </AppScreen>
  );
};

export default memo(CartScreen);
