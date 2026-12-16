import React, { memo, useCallback } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppText from '@/components/ui/appText/AppText';
import AppPress from '@/components/ui/appPress/AppPress';
import AppTag from '@/components/ui/appTag/AppTag';
import type { TableResponse } from '@/api/types';
import { createTableSelectionStyles } from '../../screens/TableSelectionScreen.styles';

interface TableCardProps {
  table: TableResponse;
  isBoundHere: boolean;
  isTablet: boolean;
  onSelect: (table: TableResponse) => void;
  styles: ReturnType<typeof createTableSelectionStyles>;
}

const TableCard: React.FC<TableCardProps> = ({
  table,
  isBoundHere,
  isTablet,
  onSelect,
  styles,
}) => {
  const { t } = useTranslation();
  const isPaymentRequested = Boolean(table.paymentRequested);
  const tone = isPaymentRequested
    ? 'error'
    : table.status === 'AVAILABLE'
    ? 'success'
    : table.status === 'OCCUPIED'
    ? 'warning'
    : table.status === 'LOCKED'
    ? 'error'
    : 'neutral';
  const statusTagLabel = isPaymentRequested ? t('table_detail.payment_badge') : table.statusLabel;

  const deviceName = table.boundDeviceName || t('table_detail.device_bound_badge');
  const deviceSummary = table.deviceBound
    ? isBoundHere
      ? t('table_detail.device_here_suffix', { name: deviceName })
      : t('table_detail.device_compact_prefix', { name: deviceName })
    : t('table_detail.unbound_compact');

  const handlePress = useCallback(() => {
    onSelect(table);
  }, [onSelect, table]);

  return (
    <View style={styles.cardWrapper}>
      <AppPress
        disableAnimation
        onPress={handlePress}
        style={[
          styles.tableCard,
          table.status === 'AVAILABLE' && styles.tableCardAvailable,
          table.status === 'OCCUPIED' && !isPaymentRequested && styles.tableCardOccupied,
          isPaymentRequested && styles.tableCardPaymentRequested,
          table.status === 'LOCKED' && styles.tableCardLocked,
          isBoundHere && styles.tableCardSelected,
        ]}>
        <View style={styles.cardHeader}>
          <View style={styles.codePill}>
            <AppText
              variant="caption"
              color="primary"
              weight="bold"
              numberOfLines={1}
              style={styles.codeText}>
              {table.code}
            </AppText>
          </View>
          <AppTag label={statusTagLabel} tone={tone} variant="soft" size="sm" />
        </View>

        <View style={styles.cardBody}>
          <AppText variant={isTablet ? 'h3' : 'subtitle'} weight="bold" numberOfLines={1}>
            {table.name}
          </AppText>
          <AppText
            variant="caption"
            color={table.deviceBound ? (isBoundHere ? 'primary' : 'secondary') : 'muted'}
            weight={isBoundHere ? 'semibold' : 'regular'}
            numberOfLines={1}>
            {deviceSummary}
          </AppText>
        </View>

        <View style={styles.cardMeta}>
          <AppText variant="caption" color="secondary" numberOfLines={1} style={styles.areaText}>
            {table.area}
          </AppText>
          <View style={styles.capacityPill}>
            <AppText variant="caption" color="primary" weight="bold">
              {t('table_detail.seats_count', { count: table.capacity })}
            </AppText>
          </View>
        </View>
      </AppPress>
    </View>
  );
};

export default memo(TableCard);
