import React, { memo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppText from '@/components/ui/appText/AppText';
import AppPress from '@/components/ui/appPress/AppPress';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import { IconPlus, IconReceipt, IconSettings, IconTablet, IconTransfer } from '@/assets/icon';
import { s } from '@/theme/Responsive';
import { ThemeTokens } from '@/theme/Colors';
import { useThemeStore } from '@/store/useThemeStore';
import NavigationService from '@/navigation/NavigationService';
import { formatCurrency, formatDate } from '@/utils/formatters';
import type { OrderResponse, TableResponse, TableStatus } from '@/api/types';
import { createTableDetailStyles } from '../../screens/TableDetailScreen.styles';

const TABLE_STATUS_OPTIONS = [
  { status: 'AVAILABLE', labelKey: 'guest.table_available' },
  { status: 'OCCUPIED', labelKey: 'guest.table_occupied' },
  { status: 'RESERVED', labelKey: 'guest.table_reserved' },
] as const;

const getTableTone = (status: TableStatus) => {
  switch (status) {
    case 'AVAILABLE':
      return 'success' as const;
    case 'OCCUPIED':
      return 'warning' as const;
    case 'LOCKED':
      return 'error' as const;
    default:
      return 'neutral' as const;
  }
};

interface TableHeroPanelProps {
  table: TableResponse;
  order: OrderResponse | null;
  isTablet: boolean;
  isBoundHere: boolean;
  canOperateTable: boolean;
  canTransferTable: boolean;
  showRequestBillTile: boolean;
  showCheckoutTile: boolean;
  showVietQrTile: boolean;
  showCancelOrderTile: boolean;
  canBindIpad: boolean;
  isManagerOrAdmin: boolean;
  onOrderForTable: () => void;
  onOpenTransfer: () => void;
  onRequestPayment: () => void;
  onOpenVietQr: () => void;
  onCancelOrder: () => void;
  onChangeTableStatus: (nextStatus: TableStatus) => void;
  onBindThisIpad: () => void;
  onOpenAdminSheet: () => void;
  styles: ReturnType<typeof createTableDetailStyles>;
}

const TableHeroPanel: React.FC<TableHeroPanelProps> = ({
  table,
  order,
  isTablet,
  isBoundHere,
  canOperateTable,
  canTransferTable,
  showRequestBillTile,
  showCheckoutTile,
  showVietQrTile,
  showCancelOrderTile,
  canBindIpad,
  isManagerOrAdmin,
  onOrderForTable,
  onOpenTransfer,
  onRequestPayment,
  onOpenVietQr,
  onCancelOrder,
  onChangeTableStatus,
  onBindThisIpad,
  onOpenAdminSheet,
  styles,
}) => {
  const { t } = useTranslation();
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];

  const isPaymentRequested = Boolean(order?.paymentRequested || table.paymentRequested);

  return (
    <>
      <View style={styles.card}>
        <View style={styles.heroHeaderRow}>
          <View style={styles.heroCodeBadge}>
            <AppText variant="h2" weight="bold" color="inverted" numberOfLines={1}>
              {table.code}
            </AppText>
          </View>
          <View style={styles.titleWrap}>
            <AppText variant={isTablet ? 'h2' : 'h3'} weight="bold" numberOfLines={2}>
              {table.name}
            </AppText>
            <AppText variant="bodySm" color="secondary">
              {table.area} • {t('table_detail.seats_count', { count: table.capacity })}
            </AppText>
          </View>
          <AppTag
            label={isPaymentRequested ? t('table_detail.payment_badge') : table.statusLabel}
            tone={isPaymentRequested ? 'error' : getTableTone(table.status)}
            variant="soft"
            size={isTablet ? 'lg' : 'md'}
          />
        </View>

        {order ? (
          <View style={styles.orderTotalStrip}>
            <View>
              <AppText variant="caption" color="secondary">
                {t('table_detail.order_code_label')}
              </AppText>
              <AppText variant="body" weight="bold">
                {order.orderCode}
              </AppText>
            </View>
            <View style={styles.orderTotalRight}>
              <AppText variant="caption" color="secondary">
                {t('guest.total_amount')}
              </AppText>
              <AppText variant={isTablet ? 'h1' : 'h2'} weight="bold" color="primary">
                {formatCurrency(order.totalAmount)}
              </AppText>
            </View>
          </View>
        ) : null}

        {table.status === 'LOCKED' ? (
          <View style={styles.lockedBanner}>
            <AppText variant="bodySm" weight="bold" color="error">
              {t('table_detail.locked_banner_title')}
            </AppText>
            <AppText variant="caption" color="secondary">
              {t('table_detail.locked_banner_desc')}
            </AppText>
          </View>
        ) : null}

        {canOperateTable && table.status !== 'LOCKED' ? (
          <AppButton size="lg" onPress={onOrderForTable}>
            <View style={styles.btnIconRow}>
              <IconPlus width={s(20)} height={s(20)} fill={theme.textInverted} />
              <AppText variant="subtitle" weight="bold" color="inverted">
                {order
                  ? t('table_detail.add_items_for_table')
                  : t('table_detail.create_order_for_table')}
              </AppText>
            </View>
          </AppButton>
        ) : null}

        {canTransferTable ||
        showRequestBillTile ||
        showCheckoutTile ||
        showVietQrTile ||
        showCancelOrderTile ? (
          <View style={styles.quickActionGrid}>
            {canTransferTable ? (
              <AppPress
                disableAnimation
                onPress={onOpenTransfer}
                style={[styles.quickTile, styles.quickTileInfo]}>
                <View style={[styles.tileIconBubble, styles.tileBubbleInfo]}>
                  <IconTransfer width={s(22)} height={s(22)} fill={theme.info} />
                </View>
                <AppText variant="body" weight="bold" numberOfLines={1}>
                  {t('table_detail.transfer_table_cta')}
                </AppText>
              </AppPress>
            ) : null}

            {showRequestBillTile ? (
              <AppPress
                disableAnimation
                onPress={onRequestPayment}
                style={[styles.quickTile, styles.quickTileWarning]}>
                <View style={[styles.tileIconBubble, styles.tileBubbleWarning]}>
                  <IconReceipt width={s(22)} height={s(22)} fill={theme.warning} />
                </View>
                <AppText variant="body" weight="bold" numberOfLines={1}>
                  {t('guest.request_payment_cta')}
                </AppText>
              </AppPress>
            ) : null}

            {showVietQrTile ? (
              <AppPress
                disableAnimation
                onPress={onOpenVietQr}
                style={[styles.quickTile, styles.quickTileInfo]}>
                <View style={[styles.tileIconBubble, styles.tileBubbleInfo]}>
                  <IconReceipt width={s(22)} height={s(22)} fill={theme.info} />
                </View>
                <AppText variant="body" weight="bold" numberOfLines={1}>
                  {t('vietqr.view_qr_cta')}
                </AppText>
              </AppPress>
            ) : null}

            {showCheckoutTile ? (
              <AppPress
                disableAnimation
                onPress={() => NavigationService.navigate('CashierScreen')}
                style={[styles.quickTile, styles.quickTileSuccess]}>
                <View style={[styles.tileIconBubble, styles.tileBubbleSuccess]}>
                  <IconReceipt width={s(22)} height={s(22)} fill={theme.success} />
                </View>
                <AppText variant="body" weight="bold" numberOfLines={1}>
                  {t('cashier.checkout_button')}
                </AppText>
              </AppPress>
            ) : null}

            {showCancelOrderTile ? (
              <AppPress
                disableAnimation
                onPress={onCancelOrder}
                style={[styles.quickTile, styles.quickTileWarning]}>
                <View style={[styles.tileIconBubble, styles.tileBubbleWarning]}>
                  <IconReceipt width={s(22)} height={s(22)} fill={theme.error} />
                </View>
                <AppText variant="body" weight="bold" color="error" numberOfLines={1}>
                  {t('order_cancel.cancel_order_cta')}
                </AppText>
              </AppPress>
            ) : null}
          </View>
        ) : null}
      </View>

      {canOperateTable ? (
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <AppText variant="subtitle" weight="bold">
              {t('table_detail.change_status_title')}
            </AppText>
            <AppText variant="caption" color="secondary">
              {t('table_detail.status_change_hint')}
            </AppText>
          </View>
          <View style={styles.statusSegmentRow}>
            {TABLE_STATUS_OPTIONS.map(option => {
              const active = table.status === option.status;
              const dotStyle =
                option.status === 'AVAILABLE'
                  ? styles.dotAvailable
                  : option.status === 'OCCUPIED'
                  ? styles.dotOccupied
                  : styles.dotReserved;

              return (
                <AppPress
                  key={option.status}
                  disableAnimation
                  onPress={() => onChangeTableStatus(option.status)}
                  style={[styles.statusSegmentBtn, active && styles.statusSegmentBtnActive]}>
                  <View style={[styles.statusDot, dotStyle]} />
                  <AppText
                    variant="bodySm"
                    weight={active ? 'bold' : 'semibold'}
                    color={active ? 'primary' : undefined}
                    numberOfLines={1}>
                    {t(option.labelKey)}
                  </AppText>
                </AppPress>
              );
            })}
          </View>
        </View>
      ) : null}

      {canBindIpad || isManagerOrAdmin ? (
        <View style={styles.card}>
          <View style={styles.deviceHeaderRow}>
            <View style={styles.tileIconBubble}>
              <IconTablet width={s(20)} height={s(20)} fill={theme.primary} />
            </View>
            <View style={styles.titleWrap}>
              <AppText variant="label" color="secondary">
                {t('table_detail.bound_device_section_title')}
              </AppText>
              {table.deviceBound ? (
                <>
                  <AppText variant="body" weight="bold">
                    {table.boundDeviceName || table.boundDeviceId}
                  </AppText>
                  <AppText variant="caption" color="secondary">
                    {t('table_detail.bound_device_meta', {
                      by: table.boundByName || '-',
                      time: table.boundAt ? formatDate(table.boundAt, 'DD/MM/YYYY HH:mm') : '-',
                    })}
                  </AppText>
                </>
              ) : (
                <AppText variant="bodySm" color="secondary">
                  {t('table_detail.no_device_bound')}
                </AppText>
              )}
            </View>
          </View>

          <View style={styles.dualActionRow}>
            {canBindIpad ? (
              <AppPress
                disableAnimation
                onPress={onBindThisIpad}
                style={[styles.subtleActionBtn, styles.flexBtn]}>
                <IconTablet width={s(18)} height={s(18)} fill={theme.primary} />
                <AppText variant="bodySm" weight="bold" color="primary" numberOfLines={1}>
                  {isBoundHere
                    ? t('table_detail.rebind_ipad_cta')
                    : t('table_detail.bind_ipad_cta')}
                </AppText>
              </AppPress>
            ) : null}

            {isManagerOrAdmin ? (
              <AppPress
                disableAnimation
                onPress={onOpenAdminSheet}
                style={[styles.subtleActionBtn, styles.flexBtn]}>
                <IconSettings width={s(18)} height={s(18)} fill={theme.text} />
                <AppText variant="bodySm" weight="bold" numberOfLines={1}>
                  {t('table_detail.admin_tools_cta')}
                </AppText>
              </AppPress>
            ) : null}
          </View>
        </View>
      ) : null}
    </>
  );
};

export default memo(TableHeroPanel);
