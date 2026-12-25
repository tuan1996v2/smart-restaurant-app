import React, { memo, useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppText from '@/components/ui/appText/AppText';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTextInput from '@/components/ui/appTextInput/AppTextInput';
import AppBottomSheet from '@/components/ui/bottomSheet/AppBottomSheet';
import { toast } from '@/components/ui/alert/useAlertStore';
import { GlobalLoading } from '@/store/useLoadingStore';
import { ThemeTokens } from '@/theme/Colors';
import { useThemeStore } from '@/store/useThemeStore';
import { normalizeApiError } from '@/api/apiClient';
import type { TableResponse } from '@/api/types';
import { guestApi } from '../../api/guestApi';
import { createTableDetailStyles } from '../../screens/TableDetailScreen.styles';

const REVOKE_DEVICE_SNAP_POINTS = [0.58];

interface RevokeDeviceSheetProps {
  visible: boolean;
  table: TableResponse | null;
  onClose: () => void;
  onRevoked: (updated: TableResponse) => void;
  styles: ReturnType<typeof createTableDetailStyles>;
}

const RevokeDeviceSheet: React.FC<RevokeDeviceSheetProps> = ({
  visible,
  table,
  onClose,
  onRevoked,
  styles,
}) => {
  const { t } = useTranslation();
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const [revokeReason, setRevokeReason] = useState('');

  useEffect(() => {
    if (visible) {
      setRevokeReason('');
    }
  }, [visible]);

  const handleConfirmRevoke = useCallback(async () => {
    if (!table) return;
    GlobalLoading.show(t('table_detail.revoking_device'));
    try {
      const updated = await guestApi.unbindDevice(table.id, revokeReason);
      onClose();
      setRevokeReason('');
      onRevoked(updated);
      toast.success(t('table_detail.revoked_device_success'));
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      GlobalLoading.hide();
    }
  }, [onClose, onRevoked, revokeReason, t, table]);

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={t('table_detail.revoke_device_cta')}
      snapPoints={REVOKE_DEVICE_SNAP_POINTS}>
      <View style={styles.sheetContent}>
        <AppText variant="bodySm" color="secondary">
          {t('table_detail.revoke_device_desc', {
            device: table?.boundDeviceName || table?.boundDeviceId || '-',
            name: table?.name ?? '',
          })}
        </AppText>
        <AppTextInput
          label={t('table_detail.revoke_reason_label')}
          value={revokeReason}
          onChangeText={setRevokeReason}
          placeholder={t('table_detail.revoke_reason_placeholder')}
          containerStyle={styles.sheetInputCompact}
        />
        <AppButton
          title={t('table_detail.confirm_revoke_cta')}
          size="lg"
          color={theme.error}
          onPress={handleConfirmRevoke}
        />
      </View>
    </AppBottomSheet>
  );
};

export default memo(RevokeDeviceSheet);
