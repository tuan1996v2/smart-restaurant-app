import React, { memo, useCallback } from 'react';
import { ActivityIndicator, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useTranslation } from 'react-i18next';
import AppText from '@/components/ui/appText/AppText';
import AppImage from '@/components/ui/appImage/AppImage';
import AppTag from '@/components/ui/appTag/AppTag';
import { toast } from '@/components/ui/alert/useAlertStore';
import { useStyles } from '@/theme/useStyles';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { formatCurrency } from '@/utils/formatters';
import { hapticFeedback } from '@/utils/haptics';
import type { VietQrResponse } from '@/api/types';
import { createVietQrStyles } from './VietQrPreviewBox.styles';

interface VietQrPreviewBoxProps {
  qrData: VietQrResponse | null;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

const VietQrPreviewBox: React.FC<VietQrPreviewBoxProps> = ({
  qrData,
  loading = false,
  error = null,
  onRetry,
}) => {
  const { t } = useTranslation();
  const styles = useStyles(createVietQrStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];

  const handleCopy = useCallback(
    async (value: string) => {
      if (!value) return;
      await Clipboard.setStringAsync(value);
      hapticFeedback.light();
      toast.success(t('vietqr.copied'));
    },
    [t],
  );

  if (loading) {
    return (
      <View style={styles.box}>
        <View style={styles.loaderWrap}>
          <ActivityIndicator color={theme.primary} />
          <AppText variant="caption" color="secondary">
            {t('vietqr.loading')}
          </AppText>
        </View>
      </View>
    );
  }

  if (error || !qrData) {
    return (
      <View style={styles.box}>
        <AppText variant="bodySm" color="error">
          {error || t('vietqr.error_load')}
        </AppText>
        {onRetry ? (
          <AppTag label={t('guest.reload')} tone="primary" variant="soft" onPress={onRetry} />
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.box}>
      <View style={styles.qrFrame}>
        <AppImage
          source={qrData.qrCodeUrl}
          recyclingKey={`qr-${qrData.orderId}-${qrData.finalAmount}`}
          cachePolicy="none"
          showSkeleton={false}
          animationDuration={0}
          contentFit="contain"
          style={styles.qrImage}
        />
      </View>

      <AppText variant="h2" color="primary" style={styles.amountText}>
        {formatCurrency(qrData.finalAmount)}
      </AppText>

      <View style={styles.metaList}>
        <View style={styles.metaRow}>
          <AppText variant="caption" color="secondary">
            {t('vietqr.bank_account')}
          </AppText>
          <View style={styles.metaValueWrap}>
            <AppText variant="caption" weight="bold" numberOfLines={1}>
              {qrData.bankId} • {qrData.accountNo}
            </AppText>
            <AppTag
              label={t('vietqr.copy')}
              tone="primary"
              variant="soft"
              size="sm"
              onPress={() => handleCopy(qrData.accountNo)}
            />
          </View>
        </View>

        <View style={styles.metaRow}>
          <AppText variant="caption" color="secondary">
            {t('vietqr.account_name')}
          </AppText>
          <AppText variant="caption" weight="semibold" numberOfLines={1}>
            {qrData.accountName}
          </AppText>
        </View>

        <View style={styles.metaRow}>
          <AppText variant="caption" color="secondary">
            {t('vietqr.transfer_content')}
          </AppText>
          <View style={styles.metaValueWrap}>
            <AppText variant="caption" weight="bold" color="primary" numberOfLines={1}>
              {qrData.addInfo}
            </AppText>
            <AppTag
              label={t('vietqr.copy')}
              tone="primary"
              variant="soft"
              size="sm"
              onPress={() => handleCopy(qrData.addInfo)}
            />
          </View>
        </View>
      </View>
    </View>
  );
};

export default memo(VietQrPreviewBox);
