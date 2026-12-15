import React, { memo, useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import type { StaticScreenProps } from '@react-navigation/native';
import { useIsFocused } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppTag from '@/components/ui/appTag/AppTag';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import { toast } from '@/components/ui/alert/useAlertStore';
import { useStyles } from '@/theme/useStyles';
import { useResponsive } from '@/theme/Responsive';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { formatDate } from '@/utils/formatters';
import { normalizeApiError } from '@/api/apiClient';
import type { TableDeviceAction, TableDeviceLogResponse } from '@/api/types';
import { guestApi } from '@/features/guest';
import { createDeviceLogsStyles } from './DeviceLogsScreen.styles';

type Props = {
  route?: StaticScreenProps<{ tableId?: number; tableCode?: string } | undefined>['route'];
};

const getActionTone = (action: TableDeviceAction) => {
  switch (action) {
    case 'BIND':
    case 'REBIND':
      return 'success' as const;
    case 'FORCE_TAKEOVER':
      return 'warning' as const;
    default:
      return 'error' as const;
  }
};

const DeviceLogsScreen: React.FC<Props> = ({ route }) => {
  const tableId = route?.params?.tableId;
  const tableCode = route?.params?.tableCode;
  const { t } = useTranslation();
  const isFocused = useIsFocused();
  const styles = useStyles(createDeviceLogsStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const { isTablet } = useResponsive();
  const numColumns = isTablet ? 2 : 1;

  const [logs, setLogs] = useState<TableDeviceLogResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadLogs = useCallback(
    async (refresh = false) => {
      if (refresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      try {
        const data = await guestApi.getDeviceLogs(tableId);
        setLogs(data);
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [tableId],
  );

  useEffect(() => {
    if (isFocused) {
      loadLogs(false);
    }
  }, [isFocused, loadLogs]);

  const renderItem = useCallback(
    ({ item }: { item: TableDeviceLogResponse }) => (
      <View style={styles.cardWrapper}>
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.titleWrap}>
              <AppText variant="h3" numberOfLines={1}>
                {item.tableCode} • {item.deviceName || item.deviceId || '-'}
              </AppText>
              <AppText variant="caption" color="secondary">
                {formatDate(item.createdAt, 'DD/MM/YYYY HH:mm')}
              </AppText>
            </View>
            <AppTag
              label={item.actionLabel}
              tone={getActionTone(item.action)}
              variant="soft"
              size="sm"
            />
          </View>

          <AppText variant="bodySm">
            {t('device_logs.actor_line', {
              name: item.actorName || item.actorUsername || '-',
              code: item.actorStaffCode || '-',
            })}
          </AppText>

          {item.note ? (
            <AppText variant="caption" color="secondary">
              {item.note}
            </AppText>
          ) : null}
        </View>
      </View>
    ),
    [styles, t],
  );

  const keyExtractor = useCallback((item: TableDeviceLogResponse) => String(item.id), []);

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader
          title={t('device_logs.title')}
          subtitle={
            tableCode
              ? t('device_logs.subtitle_table', { code: tableCode })
              : t('device_logs.subtitle_all')
          }
        />

        {isLoading ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator color={theme.primary} />
          </View>
        ) : (
          <FlashList
            data={logs}
            numColumns={numColumns}
            key={`device-logs-${numColumns}`}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={() => loadLogs(true)}
                tintColor={theme.primary}
              />
            }
            ListEmptyComponent={
              <EmptyState
                title={t('device_logs.empty_title')}
                description={t('device_logs.empty_desc')}
                actionLabel={t('guest.reload')}
                onAction={() => loadLogs(false)}
              />
            }
          />
        )}
      </View>
    </AppScreen>
  );
};

export default memo(DeviceLogsScreen);
