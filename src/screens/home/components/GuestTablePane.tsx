import React, { memo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppText from '@/components/ui/appText/AppText';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import { BoundTableBanner } from '@/features/guest';
import { ThemeTokens } from '@/theme/Colors';
import { useThemeStore } from '@/store/useThemeStore';
import NavigationService from '@/navigation/NavigationService';
import type { TableResponse } from '@/api/types';
import createStyles from '../HomeScreen.styles';

interface GuestTablePaneProps {
  boundTable: TableResponse | null;
  activeOrderId: number | null;
  isGuestKioskMode: boolean;
  isTablet: boolean;
  isTabletLandscape: boolean;
  styles: ReturnType<typeof createStyles>;
}

const GuestTablePane: React.FC<GuestTablePaneProps> = ({
  boundTable,
  activeOrderId,
  isGuestKioskMode,
  isTablet,
  isTabletLandscape,
  styles,
}) => {
  const { t } = useTranslation();
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode] || ThemeTokens.light;
  const isBoundTableLocked = boundTable?.status === 'LOCKED';
  const isPaymentRequested = Boolean(boundTable?.paymentRequested);

  return (
    <View style={[styles.sectionCard, isTabletLandscape && styles.tabletPaneGuest]}>
      <View style={[styles.sectionBody, isTabletLandscape && styles.guestSectionBodyLandscape]}>
        {!(isTabletLandscape && boundTable) ? (
          <>
            <View style={styles.sectionHeader}>
              <AppText variant="h2">{t('restaurant.guest_section_title')}</AppText>
              <AppTag
                label={
                  boundTable
                    ? isPaymentRequested
                      ? t('table_detail.payment_badge')
                      : boundTable.statusLabel
                    : t('restaurant.no_login_required')
                }
                tone={
                  isBoundTableLocked || isPaymentRequested
                    ? 'error'
                    : boundTable?.status === 'OCCUPIED'
                    ? 'warning'
                    : 'success'
                }
                variant="soft"
                size={isTablet ? 'md' : 'sm'}
              />
            </View>
            <AppText variant={isTablet ? 'body' : 'bodySm'} color="secondary">
              {t('restaurant.guest_kiosk_desc')}
            </AppText>
          </>
        ) : null}

        {boundTable ? (
          <BoundTableBanner table={boundTable} poster={isTabletLandscape} />
        ) : (
          <View style={styles.unboundBox}>
            <AppText variant={isTablet ? 'body' : 'bodySm'} weight="semibold">
              {t('restaurant.ipad_unbound_title')}
            </AppText>
            <AppText variant="caption" color="secondary">
              {t('restaurant.ipad_unbound_desc')}
            </AppText>
          </View>
        )}

        {isBoundTableLocked ? (
          <View style={styles.lockedBox}>
            <AppText variant="bodySm" weight="bold" color="error">
              {t('table_detail.locked_banner_title')}
            </AppText>
            <AppText variant="caption" color="secondary">
              {t('table_detail.locked_banner_desc')}
            </AppText>
          </View>
        ) : null}
      </View>

      {boundTable ? (
        isGuestKioskMode && isTabletLandscape ? (
          activeOrderId ? (
            <AppButton
              title={t('guest.view_order_and_pay')}
              size="lg"
              color={theme.warning}
              onPress={() =>
                NavigationService.navigate('OrderDetailScreen', { orderId: activeOrderId })
              }
            />
          ) : (
            <AppButton
              title={t('device_bind.change_table_setup')}
              size="lg"
              color={theme.info}
              onPress={() => NavigationService.navigate('DeviceBindScreen')}
            />
          )
        ) : (
          <View style={styles.utilityRow}>
            <AppButton
              title={t('restaurant.open_menu')}
              size={isTablet ? 'lg' : 'md'}
              disabled={isBoundTableLocked}
              onPress={() => NavigationService.navigate('MenuScreen')}
              style={styles.utilityBtn}
            />
            {activeOrderId ? (
              <AppButton
                title={t('guest.view_order_and_pay')}
                size={isTablet ? 'lg' : 'md'}
                color={theme.warning}
                onPress={() =>
                  NavigationService.navigate('OrderDetailScreen', { orderId: activeOrderId })
                }
                style={styles.utilityBtn}
              />
            ) : (
              <AppButton
                title={t('device_bind.change_table_setup')}
                size={isTablet ? 'lg' : 'md'}
                color={theme.info}
                onPress={() => NavigationService.navigate('DeviceBindScreen')}
                style={styles.utilityBtn}
              />
            )}
          </View>
        )
      ) : (
        <AppButton
          title={t('restaurant.setup_bound_table_cta')}
          size={isTablet ? 'lg' : 'md'}
          onPress={() => NavigationService.navigate('DeviceBindScreen')}
        />
      )}
    </View>
  );
};

export default memo(GuestTablePane);
