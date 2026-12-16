import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import Svg, { Defs, LinearGradient as SvgLinearGradient, Rect, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppTag from '@/components/ui/appTag/AppTag';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTextInput from '@/components/ui/appTextInput/AppTextInput';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import { toast } from '@/components/ui/alert/useAlertStore';
import { useStyles } from '@/theme/useStyles';
import { ms, useResponsive } from '@/theme/Responsive';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { formatCurrency } from '@/utils/formatters';
import { normalizeApiError } from '@/api/apiClient';
import type {
  DailyRevenueResponse,
  RevenueByMethodResponse,
  TopMenuItemResponse,
} from '@/api/types';
import { adminApi } from '../api/adminApi';
import { createRevenueReportStyles } from './RevenueReportScreen.styles';

const METHOD_LABEL: Record<string, string> = {
  CASH: 'Tiền mặt',
  BANK_TRANSFER: 'Chuyển khoản QR',
  CARD: 'Thẻ',
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const formatIsoDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getPresetRange = (days: number): { fromDate: string; toDate: string } => {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - Math.max(0, days - 1));
  return { fromDate: formatIsoDate(start), toDate: formatIsoDate(end) };
};

const formatShortDay = (isoDate: string): string => {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}`;
};

const formatCompactMoney = (amount: number): string => {
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `${Math.round(amount / 1_000)}k`;
  return String(Math.round(amount));
};

const CHART_HEIGHT = ms(118);
const CHART_BAR_WIDTH = ms(26);

const RevenueReportScreen: React.FC = () => {
  const { t } = useTranslation();
  const styles = useStyles(createRevenueReportStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const { isTablet, isTabletLandscape } = useResponsive();

  const [presetDays, setPresetDays] = useState<number | null>(7);
  const initialRange = useMemo(() => getPresetRange(7), []);
  const [fromDateInput, setFromDateInput] = useState(initialRange.fromDate);
  const [toDateInput, setToDateInput] = useState(initialRange.toDate);
  const [appliedRange, setAppliedRange] = useState(initialRange);

  const [items, setItems] = useState<RevenueByMethodResponse[]>([]);
  const [dailyItems, setDailyItems] = useState<DailyRevenueResponse[]>([]);
  const [topItems, setTopItems] = useState<TopMenuItemResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadReport = useCallback(
    async (refresh = false, range = appliedRange) => {
      if (refresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      try {
        const [methodsRes, dailyRes, topRes] = await Promise.all([
          adminApi.getRevenueReport(),
          adminApi.getDailyRevenueReport(range.fromDate, range.toDate),
          adminApi.getTopSellingItems(10),
        ]);
        setItems(methodsRes);
        setDailyItems(dailyRes);
        setTopItems(topRes);
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [appliedRange],
  );

  useEffect(() => {
    loadReport(false, appliedRange);
  }, [appliedRange, loadReport]);

  const handleSelectPreset = useCallback((days: number) => {
    const nextRange = getPresetRange(days);
    setPresetDays(days);
    setFromDateInput(nextRange.fromDate);
    setToDateInput(nextRange.toDate);
    setAppliedRange(nextRange);
  }, []);

  const handleApplyRange = useCallback(() => {
    const from = fromDateInput.trim();
    const to = toDateInput.trim();
    if (!DATE_PATTERN.test(from) || !DATE_PATTERN.test(to)) {
      toast.warning(t('admin.date_format_invalid'));
      return;
    }
    if (from > to) {
      toast.warning(t('admin.date_range_invalid'));
      return;
    }
    setPresetDays(null);
    setAppliedRange({ fromDate: from, toDate: to });
  }, [fromDateInput, t, toDateInput]);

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

  const maxDailyRevenue = useMemo(
    () => dailyItems.reduce((max, entry) => Math.max(max, Number(entry.totalRevenue || 0)), 0),
    [dailyItems],
  );

  const maxTopQuantity = useMemo(
    () => topItems.reduce((max, entry) => Math.max(max, Number(entry.totalQuantity || 0)), 0),
    [topItems],
  );

  const filterCardNode = (
    <View style={styles.filterCard}>
      <View style={styles.presetRow}>
        {([7, 14, 30] as const).map(days => (
          <AppTag
            key={days}
            label={t('admin.preset_days', { days })}
            tone="primary"
            variant="soft"
            size="sm"
            selected={presetDays === days}
            onPress={() => handleSelectPreset(days)}
          />
        ))}
      </View>

      <View style={styles.dateInputsRow}>
        <AppTextInput
          label={t('admin.from_date')}
          value={fromDateInput}
          onChangeText={setFromDateInput}
          placeholder="YYYY-MM-DD"
          autoCapitalize="none"
          containerStyle={styles.dateInputWrap}
        />
        <AppTextInput
          label={t('admin.to_date')}
          value={toDateInput}
          onChangeText={setToDateInput}
          placeholder="YYYY-MM-DD"
          autoCapitalize="none"
          containerStyle={styles.dateInputWrap}
        />
        <AppButton
          title={t('admin.apply_filter')}
          size="sm"
          onPress={handleApplyRange}
          style={styles.applyBtn}
        />
      </View>
    </View>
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

  const dailyChartNode = (
    <View style={styles.sectionCard}>
      <View style={styles.rowBetween}>
        <AppText variant={isTablet ? 'h2' : 'h3'}>{t('admin.daily_chart_title')}</AppText>
        <AppText variant="caption" color="secondary">
          {appliedRange.fromDate} → {appliedRange.toDate}
        </AppText>
      </View>

      {dailyItems.length === 0 ? (
        <AppText variant="bodySm" color="secondary">
          {t('admin.empty_daily_chart')}
        </AppText>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chartScrollContent}>
          {dailyItems.map(entry => {
            const rev = Number(entry.totalRevenue || 0);
            const ratio = maxDailyRevenue > 0 ? rev / maxDailyRevenue : 0;
            const barHeight = Math.max(ms(8), Math.round(ratio * CHART_HEIGHT));

            return (
              <View key={entry.reportDate} style={styles.chartBarCol}>
                <AppText variant="caption" weight="bold" color="primary" numberOfLines={1}>
                  {formatCompactMoney(rev)}
                </AppText>
                <Svg width={CHART_BAR_WIDTH} height={CHART_HEIGHT}>
                  <Defs>
                    <SvgLinearGradient
                      id={`revBarGrad-${entry.reportDate}`}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1">
                      <Stop offset="0" stopColor={theme.primary} stopOpacity="1" />
                      <Stop offset="1" stopColor={theme.accentLight} stopOpacity="0.82" />
                    </SvgLinearGradient>
                  </Defs>
                  <Rect
                    x={0}
                    y={0}
                    width={CHART_BAR_WIDTH}
                    height={CHART_HEIGHT}
                    rx={6}
                    fill={theme.inputBg}
                  />
                  <Rect
                    x={0}
                    y={CHART_HEIGHT - barHeight}
                    width={CHART_BAR_WIDTH}
                    height={barHeight}
                    rx={6}
                    fill={`url(#revBarGrad-${entry.reportDate})`}
                  />
                </Svg>
                <AppText variant="caption" weight="semibold" numberOfLines={1}>
                  {formatShortDay(entry.reportDate)}
                </AppText>
                <AppText variant="caption" color="secondary" numberOfLines={1}>
                  {t('admin.short_orders', { count: entry.totalOrders })}
                </AppText>
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );

  const topItemsNode = (
    <View style={styles.sectionCard}>
      <AppText variant={isTablet ? 'h2' : 'h3'}>{t('admin.top_items_title')}</AppText>

      {topItems.length === 0 ? (
        <AppText variant="bodySm" color="secondary">
          {t('admin.empty_top_items')}
        </AppText>
      ) : (
        topItems.map((entry, idx) => {
          const ratio = maxTopQuantity > 0 ? Number(entry.totalQuantity || 0) / maxTopQuantity : 0;
          const fillPct = `${Math.max(8, Math.round(ratio * 100))}%` as const;
          const isLastRow = idx === topItems.length - 1;

          return (
            <View
              key={entry.menuItemId}
              style={[styles.topItemRow, isLastRow && styles.topItemRowLast]}>
              <View style={styles.topItemHeader}>
                <View style={[styles.rankBadge, idx < 3 && styles.rankBadgeTop]}>
                  <AppText variant="caption" weight="bold" color={idx < 3 ? 'inverted' : 'primary'}>
                    {idx + 1}
                  </AppText>
                </View>

                <View style={styles.topItemInfo}>
                  <AppText variant="body" weight="bold" numberOfLines={1}>
                    {entry.itemName}
                  </AppText>
                  <AppText variant="caption" color="secondary">
                    {t('admin.sold_qty_count', { count: entry.totalQuantity })}
                  </AppText>
                </View>

                <View style={styles.topItemStats}>
                  <AppText variant="body" weight="bold" color="primary">
                    {formatCurrency(entry.totalRevenue)}
                  </AppText>
                </View>
              </View>

              <Svg width="100%" height={ms(6)}>
                <Rect x={0} y={0} width="100%" height={ms(6)} rx={3} fill={theme.inputBg} />
                <Rect x={0} y={0} width={fillPct} height={ms(6)} rx={3} fill={theme.primary} />
              </Svg>
            </View>
          );
        })
      )}
    </View>
  );

  const breakdownNodes = (
    <View style={styles.sectionCard}>
      <AppText variant={isTablet ? 'h2' : 'h3'}>{t('admin.revenue_by_method')}</AppText>

      {items.map(entry => {
        const share =
          totals.revenue > 0
            ? Math.round((Number(entry.totalRevenue || 0) / totals.revenue) * 100)
            : 0;
        return (
          <View key={entry.method} style={styles.methodCard}>
            <View style={styles.rowBetween}>
              <AppText variant={isTablet ? 'h3' : 'subtitle'} weight="bold">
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
              <AppText variant={isTablet ? 'h3' : 'subtitle'} weight="bold" color="success">
                {formatCurrency(entry.totalRevenue)}
              </AppText>
            </View>
          </View>
        );
      })}
    </View>
  );

  const hasAnyData = items.length > 0 || dailyItems.length > 0 || topItems.length > 0;

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader title={t('admin.report_title')} subtitle={t('admin.report_subtitle')} />

        {isLoading ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator color={theme.primary} />
          </View>
        ) : !hasAnyData ? (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={() => loadReport(true)}
                tintColor={theme.primary}
              />
            }>
            {filterCardNode}
            <EmptyState
              title={t('admin.empty_report_title')}
              description={t('admin.empty_report_desc')}
              actionLabel={t('guest.reload')}
              onAction={() => loadReport(false)}
            />
          </ScrollView>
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
            {filterCardNode}
            {isTabletLandscape ? (
              <View style={styles.landscapeSplit}>
                <View style={styles.landscapeLeft}>
                  {kpiCardsNode}
                  {dailyChartNode}
                  {breakdownNodes}
                </View>
                <View style={styles.landscapeRight}>{topItemsNode}</View>
              </View>
            ) : (
              <>
                {kpiCardsNode}
                {dailyChartNode}
                {topItemsNode}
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
