import React, { memo, useCallback, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppText from '@/components/ui/appText/AppText';
import AppPress from '@/components/ui/appPress/AppPress';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import DishThumbnail from '../DishThumbnail';
import { toast } from '@/components/ui/alert/useAlertStore';
import { GlobalLoading } from '@/store/useLoadingStore';
import { ThemeTokens } from '@/theme/Colors';
import { useThemeStore } from '@/store/useThemeStore';
import { formatCurrency } from '@/utils/formatters';
import { normalizeApiError } from '@/api/apiClient';
import NavigationService from '@/navigation/NavigationService';
import { guestApi } from '../../api/guestApi';
import { useGuestOrderStore } from '../../store/useGuestOrderStore';
import { createMenuStyles } from '../../screens/MenuScreen.styles';

interface MenuCartSidebarProps {
  staffMode: boolean;
  styles: ReturnType<typeof createMenuStyles>;
}

const MenuCartSidebar: React.FC<MenuCartSidebarProps> = ({ staffMode, styles }) => {
  const { t } = useTranslation();
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];

  const targetTable = useGuestOrderStore(state =>
    staffMode ? state.staffTargetTable : state.boundTable,
  );
  const activeOrderId = useGuestOrderStore(state =>
    staffMode ? state.staffActiveOrderId : state.activeOrderId,
  );
  const cartItems = useGuestOrderStore(state =>
    staffMode ? state.staffCartItems : state.cartItems,
  );

  const [isSubmittingQuick, setIsSubmittingQuick] = useState(false);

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

  const handleClearCart = useCallback(() => {
    const store = useGuestOrderStore.getState();
    if (staffMode) {
      store.clearStaffCart();
    } else {
      store.clearCart();
    }
  }, [staffMode]);

  const handleDecrease = useCallback(
    (menuItemId: number) => {
      const store = useGuestOrderStore.getState();
      if (staffMode) {
        store.updateStaffQuantity(menuItemId, -1);
      } else {
        store.updateQuantity(menuItemId, -1);
      }
    },
    [staffMode],
  );

  const handleIncrease = useCallback(
    (menuItemId: number) => {
      const store = useGuestOrderStore.getState();
      if (staffMode) {
        store.updateStaffQuantity(menuItemId, 1);
      } else {
        store.updateQuantity(menuItemId, 1);
      }
    },
    [staffMode],
  );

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

    const store = useGuestOrderStore.getState();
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
          store.syncBoundTable({
            ...targetTable,
            status: 'OCCUPIED',
            statusLabel: 'Đang có khách',
            activeOrderId: created.id,
          });
        }
      }

      if (staffMode) {
        store.setStaffActiveOrderId(targetOrderId);
        store.clearStaffCart();
      } else {
        store.setActiveOrderId(targetOrderId);
        store.clearCart();
      }
      toast.success(t('guest.order_submit_success'));
      NavigationService.navigate('OrderDetailScreen', { orderId: targetOrderId, staffMode });
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      setIsSubmittingQuick(false);
      GlobalLoading.hide();
    }
  }, [activeOrderId, cartItems, staffMode, t, targetTable]);

  return (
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
            onPress={handleClearCart}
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
                    disableAnimation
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
                    disableAnimation
                    onPress={() => handleIncrease(entry.menuItem.id)}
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
  );
};

export default memo(MenuCartSidebar);
