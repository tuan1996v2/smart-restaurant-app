import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Directory, DownloadTask, File, Paths } from 'expo-file-system';
import { useTranslation } from 'react-i18next';
import { cancelAnimation, useSharedValue, withTiming } from 'react-native-reanimated';
import { toast } from '@/components/ui/alert/useAlertStore';
import AppButton from '@/components/ui/appButton/AppButton';
import AppImage from '@/components/ui/appImage/AppImage';
import AppProgressBar from '@/components/ui/appProgress/AppProgressBar';
import AppText from '@/components/ui/appText/AppText';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useStyles } from '@/theme/useStyles';
import { hapticFeedback } from '@/utils/haptics';
import { createSettingsStyles } from '../SettingsScreen.styles';

const DOWNLOAD_SUBDIR = 'app-downloads';
const SAMPLE_DOCUMENT_URL = 'https://picsum.photos/id/237/1800/1200';

type DownloadStatus = 'idle' | 'downloading' | 'completed' | 'cancelled' | 'error';

export interface DownloadManagerCardProps {
  onStorageChanged?: () => void;
}

/**
 * Reusable zero-re-render download section powered by `expo-file-system` `DownloadTask`
 * and Reanimated `AppProgressBar`.
 */
export const DownloadManagerCard: React.FC<DownloadManagerCardProps> = memo(
  ({ onStorageChanged }) => {
    const { t } = useTranslation();
    const styles = useStyles(createSettingsStyles);
    const mode = useThemeStore(state => state.mode);
    const theme = ThemeTokens[mode] || ThemeTokens.light;

    const progressSV = useSharedValue(0);
    const bytesWrittenSV = useSharedValue(0);
    const totalBytesSV = useSharedValue(0);

    const [status, setStatus] = useState<DownloadStatus>('idle');
    const [downloadedUri, setDownloadedUri] = useState<string | null>(null);

    const taskRef = useRef<DownloadTask | null>(null);

    useEffect(
      () => () => {
        taskRef.current?.cancel();
        taskRef.current?.release();
        cancelAnimation(progressSV);
        cancelAnimation(bytesWrittenSV);
        cancelAnimation(totalBytesSV);
      },
      [progressSV, bytesWrittenSV, totalBytesSV],
    );

    const handleStartDownload = useCallback(async () => {
      if (status === 'downloading') return;

      progressSV.value = 0;
      bytesWrittenSV.value = 0;
      totalBytesSV.value = 0;
      setDownloadedUri(null);
      setStatus('downloading');

      try {
        const targetDir = new Directory(Paths.cache, DOWNLOAD_SUBDIR);
        targetDir.create({ intermediates: true, idempotent: true });
        const targetFile = new File(targetDir, `asset-${Date.now()}.jpg`);

        const task = new DownloadTask(SAMPLE_DOCUMENT_URL, targetFile, {
          onProgress: ({ bytesWritten, totalBytes }) => {
            bytesWrittenSV.value = bytesWritten;
            totalBytesSV.value = totalBytes;
            if (totalBytes > 0) {
              progressSV.value = Math.min(1, Math.max(0, bytesWritten / totalBytes));
            } else {
              progressSV.value = Math.min(0.95, bytesWritten / (bytesWritten + 256 * 1024));
            }
          },
        });

        taskRef.current = task;
        const savedFile = await task.downloadAsync();
        task.release();
        taskRef.current = null;

        if (savedFile?.uri) {
          progressSV.value = withTiming(1, { duration: 150 });
          if (totalBytesSV.value <= 0) {
            totalBytesSV.value = bytesWrittenSV.value;
          }
          setDownloadedUri(savedFile.uri);
          setStatus('completed');
          hapticFeedback.success();
          onStorageChanged?.();
          toast.success(t('settings.download_done'));
        } else {
          setStatus('cancelled');
        }
      } catch {
        taskRef.current?.release();
        taskRef.current = null;
        setStatus('error');
        hapticFeedback.error();
        toast.error(t('settings.download_error'));
      }
    }, [status, progressSV, bytesWrittenSV, totalBytesSV, onStorageChanged, t]);

    const handleCancel = useCallback(() => {
      taskRef.current?.cancel();
      taskRef.current?.release();
      taskRef.current = null;
      progressSV.value = 0;
      bytesWrittenSV.value = 0;
      setStatus('cancelled');
    }, [progressSV, bytesWrittenSV]);

    const statusLabel =
      status === 'downloading'
        ? t('settings.status_downloading')
        : status === 'completed'
        ? t('settings.status_completed')
        : status === 'error'
        ? t('settings.status_failed')
        : t('settings.status_ready');

    return (
      <View style={styles.blockPadding}>
        <View>
          <AppText variant="subtitle" weight="bold">
            {t('settings.offline_asset_title')}
          </AppText>
          <AppText variant="caption" color="secondary">
            {t('settings.offline_asset_desc')}
          </AppText>
        </View>

        <AppProgressBar
          progress={progressSV}
          bytesWritten={bytesWrittenSV}
          totalBytes={totalBytesSV}
          label={statusLabel}
        />

        <View style={styles.actionRow}>
          <AppButton
            size="sm"
            depth={3}
            color={theme.primary}
            style={styles.actionBtnFlex}
            loading={status === 'downloading'}
            onPress={handleStartDownload}>
            {t('settings.download_sample')}
          </AppButton>

          {status === 'downloading' ? (
            <AppButton size="sm" depth={3} color={theme.error} onPress={handleCancel}>
              {t('common.cancel')}
            </AppButton>
          ) : null}
        </View>

        {downloadedUri ? (
          <AppImage
            source={downloadedUri}
            resizeMode="cover"
            showSkeleton={false}
            style={styles.previewImage}
          />
        ) : null}
      </View>
    );
  },
);
