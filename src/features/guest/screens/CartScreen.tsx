import React, { memo, useCallback, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppPress from '@/components/ui/appPress/AppPress';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTextInput from '@/components/ui/appTextInput/AppTextInput';
import AppTag from '@/components/ui/appTag/AppTag';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import { toast } from '@/components/ui/alert/useAlertStore';
import { GlobalLoading } from '@/store/useLoadingStore';
import { useStyles } from '@/theme/useStyles';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { formatCurrency } from '@/utils/formatters';
import { normalizeApiError } from '@/api/apiClient';
import NavigationService from '@/navigation/NavigationService';
import { guestApi } from '../api/guestApi';
import { useGuestOrderStore } from '../store/useGuestOrderStore';
import { createCartStyles } from './CartScreen.styles';

const CartScreen: React.FC = () => {
  const { t } = useTranslation();
  const styles = useStyles(createCartStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];

  const selectedTable = useGuestOrderStore(state => state.selectedTable);
  const activeOrderId = useGuestOrderStore(state => state.activeOrderId);
  const cartItems = useGuestOrderStore(state => state.cartItems);
  const updateQuantity = useGuestOrderStore(state => state.updateQuantity);
  const updateNote = useGuestOrderStore(state => state.updateNote);
  const removeFromCart = useGuestOrderStore(state => state.removeFromCart);
  const setActiveOrderId = useGuestOrderStore(state => state.setActiveOrderId);
  const clearCart = useGuestOrderStore(state => state.clearCart);
  const selectTable = useGuestOrderStore(state => state.selectTable);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const subtotal = useMemo(
    () => cartItems.reduce((sum, entry) => sum + entry.menuItem.price * entry.quantity, 0),
    [cartItems],
  );

  const handleSubmitOrder = useCallback(async () => {
    if (!selectedTable) {
      toast.warning(t('guest.select_table_first'));
      NavigationService.navigate('TableSelectionScreen');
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
          tableId: selectedTable.id,
          items: cartItems.map(item => ({
            menuItemId: item.menuItem.id,
            quantity: item.quantity,
            note: item.note.trim() || undefined,
          })),
        });
        targetOrderId = created.id;
        selectTable(
          { ...selectedTable, status: 'OCCUPIED', statusLabel: 'Đang có khách' },
          created.id,
        );
      }

      setActiveOrderId(targetOrderId);
      clearCart();
      toast.success(t('guest.order_submit_success'));
      NavigationService.replace('OrderDetailScreen', { orderId: targetOrderId });
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      setIsSubmitting(false);
      GlobalLoading.hide();
    }
  }, [activeOrderId, cartItems, clearCart, selectTable, selectedTable, setActiveOrderId, t]);

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader title={t('guest.cart_title')} subtitle={selectedTable?.name} />

        {cartItems.length === 0 ? (
          <EmptyState
            title={t('guest.empty_cart_title')}
            description={t('guest.empty_cart_desc')}
            actionLabel={t('guest.back_to_menu')}
            onAction={() => NavigationService.back()}
          />
        ) : (
          <>
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <View style={styles.tableBanner}>
                <View>
                  <AppText variant="caption" color="secondary">
                    {activeOrderId
                      ? t('guest.adding_to_order', { id: activeOrderId })
                      : t('guest.new_order_for')}
                  </AppText>
                  <AppText variant="body" weight="bold">
                    {selectedTable
                      ? `${selectedTable.name} • ${selectedTable.area}`
                      : t('guest.no_table_selected')}
                  </AppText>
                </View>
                <AppTag
                  label={t('guest.change_table')}
                  size="sm"
                  variant="outline"
                  tone="primary"
                  onPress={() => NavigationService.navigate('TableSelectionScreen')}
                />
              </View>

              {cartItems.map(entry => (
                <View key={entry.menuItem.id} style={styles.cartCard}>
                  <View style={styles.cartTopRow}>
                    <View style={styles.cartTitleWrap}>
                      <AppText variant="h3">{entry.menuItem.name}</AppText>
                      <AppText variant="bodySm" color="secondary">
                        {formatCurrency(entry.menuItem.price)} x {entry.quantity}
                      </AppText>
                    </View>
                    <AppTag
                      label={t('guest.remove_item')}
                      size="sm"
                      variant="soft"
                      tone="error"
                      onPress={() => removeFromCart(entry.menuItem.id)}
                    />
                  </View>

                  <View style={styles.qtyRow}>
                    <AppText variant="body" weight="bold" color="primary">
                      {formatCurrency(entry.menuItem.price * entry.quantity)}
                    </AppText>
                    <View style={styles.qtyControl}>
                      <AppPress
                        onPress={() => updateQuantity(entry.menuItem.id, -1)}
                        style={styles.qtyButton}>
                        <AppText variant="h3" color="primary">
                          -
                        </AppText>
                      </AppPress>
                      <AppText variant="body" weight="bold">
                        {entry.quantity}
                      </AppText>
                      <AppPress
                        onPress={() => updateQuantity(entry.menuItem.id, 1)}
                        style={styles.qtyButton}>
                        <AppText variant="h3" color="primary">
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
              ))}
            </ScrollView>

            <View style={styles.footerBar}>
              <View style={styles.totalRow}>
                <AppText variant="body" color="secondary">
                  {t('guest.subtotal_label')}
                </AppText>
                <AppText variant="h2" color="primary">
                  {formatCurrency(subtotal)}
                </AppText>
              </View>
              <AppButton
                title={activeOrderId ? t('guest.add_more_items') : t('guest.place_order')}
                loading={isSubmitting}
                disabled={isSubmitting}
                onPress={handleSubmitOrder}
              />
            </View>
          </>
        )}
      </View>
    </AppScreen>
  );
};

export default memo(CartScreen);
