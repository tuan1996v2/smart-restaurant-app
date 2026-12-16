import React, { memo, useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppText from '@/components/ui/appText/AppText';
import AppPress from '@/components/ui/appPress/AppPress';
import AppTag from '@/components/ui/appTag/AppTag';
import AppBottomSheet from '@/components/ui/bottomSheet/AppBottomSheet';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import { toast } from '@/components/ui/alert/useAlertStore';
import { GlobalLoading } from '@/store/useLoadingStore';
import { ThemeTokens } from '@/theme/Colors';
import { useThemeStore } from '@/store/useThemeStore';
import { normalizeApiError } from '@/api/apiClient';
import NavigationService from '@/navigation/NavigationService';
import type { FloorResponse, TableResponse } from '@/api/types';
import { guestApi } from '../../api/guestApi';
import { createTableDetailStyles } from '../../screens/TableDetailScreen.styles';

const SEAT_FILTER_OPTIONS = [undefined, 4, 6] as const;

interface TransferTableSheetProps {
  visible: boolean;
  table: TableResponse | null;
  floors: FloorResponse[];
  onClose: () => void;
  styles: ReturnType<typeof createTableDetailStyles>;
}

const TransferTableSheet: React.FC<TransferTableSheetProps> = ({
  visible,
  table,
  floors,
  onClose,
  styles,
}) => {
  const { t } = useTranslation();
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const tableId = table?.id;

  const [availableTables, setAvailableTables] = useState<TableResponse[]>([]);
  const [areaFilter, setAreaFilter] = useState<string | undefined>(undefined);
  const [minCapacity, setMinCapacity] = useState<number | undefined>(undefined);
  const [loadingTargets, setLoadingTargets] = useState(false);

  const loadTransferTargets = useCallback(
    async (area?: string, minCap?: number) => {
      if (!tableId) return;
      setLoadingTargets(true);
      try {
        const res = await guestApi.searchTables({
          status: 'AVAILABLE',
          area,
          minCapacity: minCap,
          page: 0,
          size: 50,
        });
        setAvailableTables(res.content.filter(entry => entry.id !== tableId));
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        setLoadingTargets(false);
      }
    },
    [tableId],
  );

  useEffect(() => {
    if (visible && tableId) {
      setAreaFilter(undefined);
      setMinCapacity(undefined);
      loadTransferTargets(undefined, undefined);
    }
  }, [loadTransferTargets, tableId, visible]);

  const handleConfirmTransfer = useCallback(
    async (target: TableResponse) => {
      if (!table) return;
      GlobalLoading.show(t('table_detail.transferring_table'));
      try {
        const destTable = await guestApi.transferTable(table.id, target.id);
        onClose();
        toast.success(t('table_detail.transfer_success', { name: destTable.name }));
        NavigationService.replace('TableDetailScreen', { tableId: destTable.id });
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        GlobalLoading.hide();
      }
    },
    [onClose, t, table],
  );

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={t('table_detail.transfer_sheet_title')}>
      <View style={styles.sheetContent}>
        <AppText variant="bodySm" color="secondary">
          {t('table_detail.transfer_sheet_desc', { name: table?.name ?? '' })}
        </AppText>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalChipRow}>
          {SEAT_FILTER_OPTIONS.map(cap => (
            <AppTag
              key={cap ?? 'all'}
              label={
                cap
                  ? t('table_detail.transfer_seats_min', { count: cap })
                  : t('table_detail.transfer_seats_all')
              }
              size="sm"
              variant="soft"
              tone="success"
              selected={minCapacity === cap}
              onPress={() => {
                setMinCapacity(cap);
                loadTransferTargets(areaFilter, cap);
              }}
            />
          ))}
        </ScrollView>

        {floors.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalChipRow}>
            <AppTag
              label={t('guest.filter_all')}
              size="sm"
              variant="outline"
              tone="primary"
              selected={areaFilter === undefined}
              onPress={() => {
                setAreaFilter(undefined);
                loadTransferTargets(undefined, minCapacity);
              }}
            />
            {floors.map(floor => (
              <AppTag
                key={floor.id}
                label={floor.name}
                size="sm"
                variant="outline"
                tone="primary"
                selected={areaFilter === floor.name}
                onPress={() => {
                  setAreaFilter(floor.name);
                  loadTransferTargets(floor.name, minCapacity);
                }}
              />
            ))}
          </ScrollView>
        ) : null}

        {loadingTargets ? (
          <View style={styles.sheetLoader}>
            <ActivityIndicator color={theme.primary} />
          </View>
        ) : availableTables.length === 0 ? (
          <EmptyState
            title={t('table_detail.no_available_transfer_title')}
            description={t('table_detail.no_available_transfer_desc')}
          />
        ) : (
          <View style={styles.transferListContent}>
            {availableTables.map(candidate => (
              <AppPress
                key={candidate.id}
                disableAnimation
                onPress={() => handleConfirmTransfer(candidate)}
                style={styles.transferOptionCard}>
                <View style={styles.transferOptionInfo}>
                  <AppText variant="body" weight="bold">
                    {candidate.name}
                  </AppText>
                  <AppText variant="caption" color="secondary">
                    {candidate.code} • {candidate.area} •{' '}
                    {t('table_detail.seats_count', { count: candidate.capacity })}
                  </AppText>
                </View>
                <AppTag
                  label={t('table_detail.select_transfer_target')}
                  tone="success"
                  variant="soft"
                  size="sm"
                />
              </AppPress>
            ))}
          </View>
        )}
      </View>
    </AppBottomSheet>
  );
};

export default memo(TransferTableSheet);
