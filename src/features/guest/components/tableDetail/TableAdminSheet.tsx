import React, { memo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppText from '@/components/ui/appText/AppText';
import AppPress from '@/components/ui/appPress/AppPress';
import AppBottomSheet from '@/components/ui/bottomSheet/AppBottomSheet';
import { IconLock, IconSettings, IconTablet } from '@/assets/icon';
import { s } from '@/theme/Responsive';
import { ThemeTokens } from '@/theme/Colors';
import { useThemeStore } from '@/store/useThemeStore';
import NavigationService from '@/navigation/NavigationService';
import type { TableResponse } from '@/api/types';
import { createTableDetailStyles } from '../../screens/TableDetailScreen.styles';

const TABLE_ADMIN_SNAP_POINTS = [0.68];

interface TableAdminSheetProps {
  visible: boolean;
  table: TableResponse | null;
  onClose: () => void;
  onOpenEdit: () => void;
  onToggleLock: () => void;
  onOpenRevoke: () => void;
  onDeleteTable: () => void;
  styles: ReturnType<typeof createTableDetailStyles>;
}

const TableAdminSheet: React.FC<TableAdminSheetProps> = ({
  visible,
  table,
  onClose,
  onOpenEdit,
  onToggleLock,
  onOpenRevoke,
  onDeleteTable,
  styles,
}) => {
  const { t } = useTranslation();
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={t('table_detail.admin_tools_cta')}
      subtitle={t('table_detail.admin_tools_desc')}
      snapPoints={TABLE_ADMIN_SNAP_POINTS}>
      <View style={styles.sheetContent}>
        <AppPress
          disableAnimation
          onPress={() => {
            onClose();
            if (table) {
              NavigationService.navigate('DeviceLogsScreen', {
                tableId: table.id,
                tableCode: table.code,
              });
            }
          }}
          style={styles.adminMenuRow}>
          <View style={[styles.tileIconBubble, styles.tileBubbleInfo]}>
            <IconTablet width={s(20)} height={s(20)} fill={theme.info} />
          </View>
          <AppText variant="body" weight="bold" style={styles.adminMenuLabel}>
            {t('table_detail.view_device_logs_cta')}
          </AppText>
        </AppPress>

        <AppPress disableAnimation onPress={onOpenEdit} style={styles.adminMenuRow}>
          <View style={[styles.tileIconBubble, styles.tileBubblePrimary]}>
            <IconSettings width={s(20)} height={s(20)} fill={theme.primary} />
          </View>
          <AppText variant="body" weight="bold" style={styles.adminMenuLabel}>
            {t('table_detail.edit_table_cta')}
          </AppText>
        </AppPress>

        <AppPress disableAnimation onPress={onToggleLock} style={styles.adminMenuRow}>
          <View
            style={[
              styles.tileIconBubble,
              table?.status === 'LOCKED' ? styles.tileBubbleSuccess : styles.tileBubbleWarning,
            ]}>
            <IconLock
              width={s(20)}
              height={s(20)}
              fill={table?.status === 'LOCKED' ? theme.success : theme.warning}
            />
          </View>
          <AppText variant="body" weight="bold" style={styles.adminMenuLabel}>
            {table?.status === 'LOCKED'
              ? t('table_detail.unlock_table_cta')
              : t('table_detail.lock_table_cta')}
          </AppText>
        </AppPress>

        {table?.deviceBound ? (
          <AppPress
            disableAnimation
            onPress={onOpenRevoke}
            style={[styles.adminMenuRow, styles.adminMenuRowDanger]}>
            <View style={[styles.tileIconBubble, styles.tileBubbleDanger]}>
              <IconTablet width={s(20)} height={s(20)} fill={theme.error} />
            </View>
            <AppText variant="body" weight="bold" color="error" style={styles.adminMenuLabel}>
              {t('table_detail.revoke_device_cta')}
            </AppText>
          </AppPress>
        ) : null}

        <AppPress
          disableAnimation
          onPress={onDeleteTable}
          style={[styles.adminMenuRow, styles.adminMenuRowDanger]}>
          <View style={[styles.tileIconBubble, styles.tileBubbleDanger]}>
            <IconSettings width={s(20)} height={s(20)} fill={theme.error} />
          </View>
          <AppText variant="body" weight="bold" color="error" style={styles.adminMenuLabel}>
            {t('table_detail.delete_table_cta')}
          </AppText>
        </AppPress>
      </View>
    </AppBottomSheet>
  );
};

export default memo(TableAdminSheet);
