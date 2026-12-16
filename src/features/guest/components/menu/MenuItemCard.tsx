import React, { memo, useCallback } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import AppText from '@/components/ui/appText/AppText';
import AppPress from '@/components/ui/appPress/AppPress';
import DishThumbnail from '../DishThumbnail';
import { formatCurrency } from '@/utils/formatters';
import type { MenuItemResponse } from '@/api/types';
import { useGuestOrderStore } from '../../store/useGuestOrderStore';
import { createMenuStyles } from '../../screens/MenuScreen.styles';

const TOP_SCRIM_COLORS = ['rgba(15, 23, 42, 0.45)', 'rgba(15, 23, 42, 0)'] as const;
const LIGHT_GLASS_COLORS = ['rgba(255, 255, 255, 0.54)', 'rgba(248, 250, 252, 0.74)'] as const;
const DARK_GLASS_COLORS = ['rgba(15, 23, 42, 0.50)', 'rgba(15, 23, 42, 0.74)'] as const;

export interface MenuItemCardProps {
  item: MenuItemResponse;
  staffMode: boolean;
  isTablet: boolean;
  isDark: boolean;
  addLabel: string;
  styles: ReturnType<typeof createMenuStyles>;
}

const MenuItemCard: React.FC<MenuItemCardProps> = ({
  item,
  staffMode,
  isTablet,
  isDark,
  addLabel,
  styles,
}) => {
  // Atomic primitive selector: tapping +/- only re-renders this card, never siblings or MenuScreen.
  const quantity = useGuestOrderStore(
    useCallback(
      state => {
        const list = staffMode ? state.staffCartItems : state.cartItems;
        const found = list.find(entry => entry.menuItem.id === item.id);
        return found ? found.quantity : 0;
      },
      [item.id, staffMode],
    ),
  );

  const handleAdd = useCallback(() => {
    const store = useGuestOrderStore.getState();
    if (staffMode) {
      store.addToStaffCart(item);
    } else {
      store.addToCart(item);
    }
  }, [item, staffMode]);

  const handleDecrease = useCallback(() => {
    const store = useGuestOrderStore.getState();
    if (staffMode) {
      store.updateStaffQuantity(item.id, -1);
    } else {
      store.updateQuantity(item.id, -1);
    }
  }, [item.id, staffMode]);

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
                      onPress={handleDecrease}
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
                      onPress={handleAdd}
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
                    onPress={handleAdd}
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
};

export default memo(MenuItemCard);
