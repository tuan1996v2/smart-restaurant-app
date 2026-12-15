import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import createStyles from '../screen/QrScanScreen.styles';
import { useStyles } from '@/theme/useStyles';
import AppButton from '@/components/ui/appButton/AppButton';

interface ScannerControlsProps {
  isScanning: boolean;
  isBulkMode: boolean;
  flashEnabled: boolean;
  onToggleScan: () => void;
  onToggleBulkMode: () => void;
  onToggleFlash: () => void;
  onPickImage: () => void;
}

export const ScannerControls: React.FC<ScannerControlsProps> = ({
  isScanning,
  isBulkMode,
  flashEnabled,
  onToggleScan,
  onToggleBulkMode,
  onToggleFlash,
  onPickImage,
}) => {
  const styles = useStyles(createStyles);
  const { t } = useTranslation();

  return (
    <View style={styles.controls}>
      <AppButton onPress={onToggleScan}>
        {isScanning ? t('qr_scan.stop_scan') : t('qr_scan.start_scan')}
      </AppButton>

      <AppButton onPress={onToggleBulkMode}>
        {isBulkMode ? t('qr_scan.bulk_mode_on') : t('qr_scan.bulk_mode_off')}
      </AppButton>

      {isScanning && (
        <AppButton onPress={onToggleFlash}>
          {flashEnabled ? t('qr_scan.flash_on') : t('qr_scan.flash_off')}
        </AppButton>
      )}

      <AppButton onPress={onPickImage}>{t('qr_scan.scan_gallery')}</AppButton>
    </View>
  );
};
