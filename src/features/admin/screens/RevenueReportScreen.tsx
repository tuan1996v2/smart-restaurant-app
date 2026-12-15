import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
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
import { formatCurrency } from '@/utils/formatters';
import { normalizeApiError } from '@/api/apiClient';
import type { RevenueByMethodResponse } from '@/api/types';
import { adminApi } from '../api/adminApi';
import { createRevenueReportStyles } from './RevenueReportScreen.styles';

const METHOD_LABEL: Record<string, string> = {
  CASH: 'Tiền mặt',
  BANK_TRANSFER: 'Chuyển khoản QR',
  CARD: 'Thẻ',
};

const RevenueReportScreen: React.FC = () => {
  const { t } = useTranslation();
  const styles = useStyles(createRevenueReportStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const { isTablet, isTabletLandscape } = useResponsive();

  const [items, setItems] = useState<RevenueByMethodResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadReport = useCallback(async (refresh = false) => {
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    try {
      const data = await adminApi.getRevenueReport();
      setItems(data);
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadReport(false);
  }, [loadReport]);

  const totals = useMemo(
    () =>
      items.reduce(
        (acc, entry) => {
          acc.revenue += Number(entry.totalRevenue || 0);
          acc.orders += Number(entry.totalOrders || 0);
          return acc;
        },
        { revenue: 0, orders: 0 },
      ),
    [items],
  );

  const kpiCardsNode = (
    <View style={styles.kpiRow}>
      <View style={styles.kpiCard}>
        <AppText variant={isTablet ? 'bodySm' : 'caption'} color="secondary">
          {t('admin.total_revenue')}
        </AppText>
        <AppText variant={isTablet ? 'h1' : 'h2'} color="primary">
          {formatCurrency(totals.revenue)}
        </AppText>
      </View>

      <View style={styles.kpiCard}>
        <AppText variant={isTablet ? 'bodySm' : 'caption'} color="secondary">
          {t('admin.total_orders')}
        </AppText>
        <AppText variant={isTablet ? 'h1' : 'h2'}>{totals.orders}</AppText>
      </View>
    </View>
  );

  const breakdownNodes = (
    <>
      <AppText variant={isTablet ? 'h2' : 'h3'} style={styles.sectionTitle}>
        {t('admin.revenue_by_method')}
      </AppText>

      {items.map(entry => {
        const share =
          totals.revenue > 0
            ? Math.round((Number(entry.totalRevenue || 0) / totals.revenue) * 100)
            : 0;
        return (
          <View key={entry.method} style={styles.methodCard}>
            <View style={styles.rowBetween}>
              <AppText variant={isTablet ? 'h2' : 'h3'}>
                {METHOD_LABEL[entry.method] ?? entry.method}
              </AppText>
              <AppTag
                label={`${share}%`}
                tone="primary"
                variant="soft"
                size={isTablet ? 'md' : 'sm'}
              />
            </View>

            <View style={styles.rowBetween}>
              <AppText variant={isTablet ? 'body' : 'bodySm'} color="secondary">
                {t('admin.orders_count', { count: entry.totalOrders })}
              </AppText>
              <AppText variant={isTablet ? 'h2' : 'h3'} color="success">
                {formatCurrency(entry.totalRevenue)}
              </AppText>
            </View>
          </View>
        );
      })}
    </>
  );

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader title={t('admin.report_title')} subtitle={t('admin.report_subtitle')} />

        {isLoading ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator color={theme.primary} />
          </View>
        ) : items.length === 0 ? (
          <EmptyState
            title={t('admin.empty_report_title')}
            description={t('admin.empty_report_desc')}
            actionLabel={t('guest.reload')}
            onAction={() => loadReport(false)}
          />
        ) : (
          <ScrollView
            contentContainerStyle={[
              styles.scrollContent,
              isTabletLandscape && styles.scrollContentLandscape,
            ]}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={() => loadReport(true)}
                tintColor={theme.primary}
              />
            }
            showsVerticalScrollIndicator={false}>
            {isTabletLandscape ? (
              <View style={styles.landscapeSplit}>
                <View style={styles.landscapeLeft}>{kpiCardsNode}</View>
                <View style={styles.landscapeRight}>{breakdownNodes}</View>
              </View>
            ) : (
              <>
                {kpiCardsNode}
                {breakdownNodes}
              </>
            )}
          </ScrollView>
        )}
      </View>
    </AppScreen>
  );
};

export default memo(RevenueReportScreen);
