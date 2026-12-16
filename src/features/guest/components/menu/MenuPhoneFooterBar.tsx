import React, { memo, useCallback, useMemo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppText from '@/components/ui/appText/AppText';
import AppButton from '@/components/ui/appButton/AppButton';
import NavigationService from '@/navigation/NavigationService';
import { formatCurrency } from '@/utils/formatters';
import { useGuestOrderStore } from '../../store/useGuestOrderStore';
import { createMenuStyles } from '../../screens/MenuScreen.styles';

interface MenuPhoneFooterBarProps {
  staffMode: boolean;
  isTablet: boolean;
  styles: ReturnType<typeof createMenuStyles>;
}

const MenuPhoneFooterBar: React.FC<MenuPhoneFooterBarProps> = ({ staffMode, isTablet, styles }) => {
  const { t } = useTranslation();
  const cartItems = useGuestOrderStore(state =>
    staffMode ? state.staffCartItems : state.cartItems,
  );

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

  const handleOpenCart = useCallback(() => {
    NavigationService.navigate('CartScreen', { staffMode });
  }, [staffMode]);

  if (cartSummary.count === 0) return null;

  return (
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
  );
};

export default memo(MenuPhoneFooterBar);
