import React, { memo, useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppBottomSheet from '@/components/ui/bottomSheet/AppBottomSheet';
import AppButton from '@/components/ui/appButton/AppButton';
import AppText from '@/components/ui/appText/AppText';
import { normalizeApiError } from '@/api/apiClient';
import type { VietQrResponse } from '@/api/types';
import { useStyles } from '@/theme/useStyles';
import { guestApi } from '../../api/guestApi';
import VietQrPreviewBox from './VietQrPreviewBox';
import { createVietQrStyles } from './VietQrPreviewBox.styles';

const VIET_QR_SNAP_POINTS = [0.72, 0.88];

interface VietQrSheetProps {
  visible: boolean;
  orderId: number | null;
  orderCode?: string | null;
  onClose: () => void;
}

const VietQrSheet: React.FC<VietQrSheetProps> = ({ visible, orderId, orderCode, onClose }) => {
  const { t } = useTranslation();
  const styles = useStyles(createVietQrStyles);

  const [qrData, setQrData] = useState<VietQrResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadQr = useCallback(async () => {
    if (!orderId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await guestApi.getVietQr(orderId);
      setQrData(res);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    if (visible && orderId) {
      loadQr();
    } else if (!visible) {
      setQrData(null);
      setError(null);
    }
  }, [loadQr, orderId, visible]);

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={t('vietqr.sheet_title')}
      subtitle={orderCode || undefined}
      snapPoints={VIET_QR_SNAP_POINTS}>
      <View style={styles.sheetBody}>
        <AppText variant="bodySm" color="secondary">
          {t('vietqr.sheet_subtitle')}
        </AppText>
        <VietQrPreviewBox qrData={qrData} loading={loading} error={error} onRetry={loadQr} />
        <AppButton title={t('common.close')} onPress={onClose} />
      </View>
    </AppBottomSheet>
  );
};

export default memo(VietQrSheet);
