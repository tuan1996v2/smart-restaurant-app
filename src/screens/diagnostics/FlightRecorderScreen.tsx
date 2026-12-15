import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import { useAlertStore } from '@/components/ui/alert/useAlertStore';
import { copyToClipboard } from '@/libs/requests-inspector';
import {
  buildDiagnosticReport,
  clearFlightRecorder,
  getCurrentSession,
  getLastSession,
  observability,
  type Breadcrumb,
  type BreadcrumbCategory,
  type SessionRecord,
} from '@/libs/observability';
import { useStyles } from '@/theme/useStyles';
import { createStyles } from './FlightRecorderScreen.styles';

type SessionTab = 'last' | 'current';
type FilterCategory = 'ALL' | BreadcrumbCategory;

const FILTER_OPTIONS: FilterCategory[] = ['ALL', 'ERROR', 'NAV', 'API', 'LIFECYCLE', 'ACTION'];

const formatClock = (timestamp: number): string => {
  const date = new Date(timestamp);
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
};

const cleanStackTrace = (rawStack?: string): string => {
  if (!rawStack) return '';
  return rawStack
    .split('\n')
    .slice(0, 6)
    .map(line => line.replace(/http:\/\/localhost:\d+\/[^\s)]+/g, 'app-bundle').trim())
    .join('\n');
};

const formatMetaEntries = (data?: Record<string, unknown>): string[] => {
  if (!data) return [];
  return Object.entries(data)
    .filter(([, v]) => v !== undefined && v !== null)
    .slice(0, 4)
    .map(([k, v]) => {
      if (k === 'durationMs') return `${String(v)}ms`;
      if (k === 'isFatal') return v ? 'Fatal' : 'Non-fatal';
      if (k === 'screen') return `Màn: ${String(v)}`;
      return `${k}: ${String(v)}`;
    });
};

interface BreadcrumbItemProps {
  item: Breadcrumb;
  isLast: boolean;
  categoryLabel: string;
  styles: ReturnType<typeof createStyles>;
}

const BreadcrumbRow = React.memo(function BreadcrumbRow({
  item,
  isLast,
  categoryLabel,
  styles,
}: BreadcrumbItemProps) {
  const { dotStyle, pillStyle } = useMemo(() => {
    switch (item.category) {
      case 'ERROR':
        return { dotStyle: styles.dotError, pillStyle: styles.catError };
      case 'NAV':
        return { dotStyle: styles.dotNav, pillStyle: styles.catNav };
      case 'API':
        return { dotStyle: styles.dotApi, pillStyle: styles.catApi };
      case 'LIFECYCLE':
        return { dotStyle: styles.dotLifecycle, pillStyle: styles.catLifecycle };
      case 'ACTION':
        return { dotStyle: styles.dotAction, pillStyle: styles.catAction };
      default:
        return { dotStyle: styles.dotSystem, pillStyle: styles.catSystem };
    }
  }, [item.category, styles]);

  const metaChips = useMemo(() => formatMetaEntries(item.data), [item.data]);

  return (
    <View style={styles.timelineRow}>
      <View style={styles.timelineRail}>
        <View style={[styles.timelineDot, dotStyle]} />
        {!isLast ? <View style={styles.timelineLine} /> : null}
      </View>

      <View style={styles.crumbCard}>
        <View style={styles.crumbTop}>
          <View style={[styles.catPill, pillStyle]}>
            <Text style={styles.catText}>{categoryLabel}</Text>
          </View>
          <Text style={styles.crumbTime}>{formatClock(item.timestamp)}</Text>
        </View>

        <Text style={styles.crumbMessage}>{item.message}</Text>

        {metaChips.length > 0 ? (
          <View style={styles.crumbMetaRow}>
            {metaChips.map(chip => (
              <View key={chip} style={styles.crumbMetaChip}>
                <Text style={styles.crumbMetaText}>{chip}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
});

export default function FlightRecorderScreen() {
  const { t } = useTranslation();
  const styles = useStyles(createStyles);
  const showToast = useAlertStore(state => state.showToast);

  const [lastSession, setLastSession] = useState<SessionRecord | null>(() => getLastSession());
  const [currentSession, setCurrentSession] = useState<SessionRecord | null>(() =>
    getCurrentSession(),
  );
  const [selectedTab, setSelectedTab] = useState<SessionTab>(() =>
    getLastSession()?.crashed ? 'last' : 'current',
  );
  const [filter, setFilter] = useState<FilterCategory>('ALL');
  const [showTechStack, setShowTechStack] = useState(false);

  const refreshSessions = useCallback(() => {
    setLastSession(getLastSession());
    setCurrentSession(getCurrentSession());
  }, []);

  const activeSession = selectedTab === 'last' ? lastSession : currentSession;

  const filteredBreadcrumbs = useMemo(() => {
    const items = activeSession?.breadcrumbs ?? [];
    const reversed = [...items].reverse();
    if (filter === 'ALL') {
      return reversed;
    }
    return reversed.filter(crumb => crumb.category === filter);
  }, [activeSession?.breadcrumbs, filter]);

  const getCategoryLabel = useCallback(
    (category: FilterCategory): string => {
      switch (category) {
        case 'ALL':
          return t('diagnostics.filter_all');
        case 'ERROR':
          return t('diagnostics.filter_error');
        case 'NAV':
          return t('diagnostics.filter_nav');
        case 'API':
          return t('diagnostics.filter_api');
        case 'LIFECYCLE':
          return t('diagnostics.filter_lifecycle');
        case 'ACTION':
          return t('diagnostics.filter_action');
        default:
          return 'Hệ thống';
      }
    },
    [t],
  );

  const handleCopyReport = useCallback(async () => {
    const report = buildDiagnosticReport(activeSession);
    if (await copyToClipboard(report)) {
      showToast(t('diagnostics.copied'), 'success');
    }
  }, [activeSession, showToast, t]);

  const handleTestError = useCallback(() => {
    observability.testNonFatalError();
    setSelectedTab('current');
    refreshSessions();
    showToast(t('diagnostics.test_recorded'), 'warning');
  }, [refreshSessions, showToast, t]);

  const handleClear = useCallback(() => {
    clearFlightRecorder();
    refreshSessions();
    showToast(t('diagnostics.cleared'), 'success');
  }, [refreshSessions, showToast, t]);

  const renderItem = useCallback(
    ({ item, index }: { item: Breadcrumb; index: number }) => (
      <BreadcrumbRow
        item={item}
        isLast={index === filteredBreadcrumbs.length - 1}
        categoryLabel={getCategoryLabel(item.category)}
        styles={styles}
      />
    ),
    [filteredBreadcrumbs.length, getCategoryLabel, styles],
  );

  const keyExtractor = useCallback((item: Breadcrumb) => item.id, []);

  const listHeader = useMemo(
    () => (
      <View style={styles.listHeader}>
        {/* Session Switcher */}
        <View style={styles.tabRow}>
          <Pressable
            style={[styles.tabBtn, selectedTab === 'current' && styles.tabBtnActive]}
            onPress={() => setSelectedTab('current')}>
            <Text style={[styles.tabText, selectedTab === 'current' && styles.tabTextActive]}>
              {t('diagnostics.current_session')}
            </Text>
          </Pressable>

          <Pressable
            style={[styles.tabBtn, selectedTab === 'last' && styles.tabBtnActive]}
            onPress={() => setSelectedTab('last')}>
            <Text style={[styles.tabText, selectedTab === 'last' && styles.tabTextActive]}>
              {t('diagnostics.last_session')}
            </Text>
            {lastSession?.crashed ? (
              <View style={styles.crashedBadge}>
                <Text style={styles.crashedBadgeText}>{t('diagnostics.crashed_badge')}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>

        {/* Compact Tester-friendly Session Summary */}
        {activeSession ? (
          <View style={styles.summaryCard}>
            <View style={styles.summaryTopRow}>
              <View
                style={[
                  styles.statusPill,
                  activeSession.crashed ? styles.statusPillError : styles.statusPillOk,
                ]}>
                <View style={activeSession.crashed ? styles.statusDotError : styles.statusDotOk} />
                <Text style={activeSession.crashed ? styles.statusTextError : styles.statusTextOk}>
                  {activeSession.crashed
                    ? t('diagnostics.status_crashed')
                    : t('diagnostics.status_ok')}
                </Text>
              </View>
              <Text style={styles.summaryMetaText}>
                {`${activeSession.breadcrumbs.length} / 100`}
              </Text>
            </View>

            <Text style={styles.summaryMetaText}>
              {`v${activeSession.appVersion} • ${activeSession.platform.toUpperCase()} (${
                activeSession.env
              }) • ${formatClock(activeSession.startedAt)}`}
            </Text>
            <Text style={styles.sessionIdText} numberOfLines={1}>
              {activeSession.sessionId}
            </Text>
          </View>
        ) : null}

        {/* Human-readable Crash Summary Card */}
        {activeSession?.lastCrash ? (
          <View style={styles.crashCard}>
            <View style={styles.crashHeader}>
              <Text style={styles.crashTitle} numberOfLines={1}>
                {activeSession.lastCrash.name}
              </Text>
              <View style={styles.crashTag}>
                <Text style={styles.crashTagText}>
                  {activeSession.lastCrash.isFatal ? 'FATAL' : 'NON-FATAL'}
                </Text>
              </View>
            </View>

            {activeSession.lastCrash.screen ? (
              <View style={styles.crashScreenRow}>
                <Text style={styles.crashScreenLabel}>{t('diagnostics.screen_label')}</Text>
                <Text style={styles.crashScreenValue}>{activeSession.lastCrash.screen}</Text>
              </View>
            ) : null}

            <Text style={styles.crashMessage}>{activeSession.lastCrash.message}</Text>

            {activeSession.lastCrash.stack ? (
              <>
                <Pressable
                  style={styles.toggleStackBtn}
                  onPress={() => setShowTechStack(prev => !prev)}>
                  <Text style={styles.toggleStackText}>
                    {showTechStack ? t('diagnostics.hide_details') : t('diagnostics.tech_details')}
                  </Text>
                </Pressable>
                {showTechStack ? (
                  <View style={styles.crashStackBox}>
                    <Text style={styles.crashStack}>
                      {cleanStackTrace(activeSession.lastCrash.stack)}
                    </Text>
                  </View>
                ) : null}
              </>
            ) : null}
          </View>
        ) : null}

        {/* Tester Quick Actions */}
        <View style={styles.actionRow}>
          <Pressable style={styles.primaryBtn} onPress={handleCopyReport}>
            <Text style={styles.primaryBtnText}>{t('diagnostics.copy_report')}</Text>
          </Pressable>
          <Pressable style={styles.secondaryBtn} onPress={handleTestError}>
            <Text style={styles.secondaryBtnText}>{t('diagnostics.test_error')}</Text>
          </Pressable>
          <Pressable style={styles.secondaryBtn} onPress={handleClear}>
            <Text style={styles.secondaryBtnText}>{t('diagnostics.clear')}</Text>
          </Pressable>
        </View>

        {/* Horizontal Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}>
          {FILTER_OPTIONS.map(option => {
            const isActive = filter === option;
            return (
              <Pressable
                key={option}
                style={[styles.filterChip, isActive && styles.filterChipActive]}
                onPress={() => setFilter(option)}>
                <Text style={[styles.filterText, isActive && styles.filterTextActive]}>
                  {getCategoryLabel(option)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    ),
    [
      activeSession,
      filter,
      getCategoryLabel,
      handleClear,
      handleCopyReport,
      handleTestError,
      lastSession?.crashed,
      selectedTab,
      showTechStack,
      styles,
      t,
    ],
  );

  return (
    <AppScreen edges={['bottom']}>
      <View style={styles.container}>
        <AppHeader
          title={t('diagnostics.title')}
          subtitle={t('diagnostics.subtitle')}
          rightComponent={
            <Pressable style={styles.headerCopyBtn} onPress={handleCopyReport}>
              <Text style={styles.headerCopyText}>{t('diagnostics.copy_short')}</Text>
            </Pressable>
          }
        />

        <FlatList
          data={filteredBreadcrumbs}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          ListHeaderComponent={listHeader}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>{t('diagnostics.empty')}</Text>
            </View>
          }
        />
      </View>
    </AppScreen>
  );
}
