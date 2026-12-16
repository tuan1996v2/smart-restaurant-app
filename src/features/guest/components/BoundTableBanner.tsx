import React, { memo } from 'react';
import { Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import AppText from '@/components/ui/appText/AppText';
import AppTag from '@/components/ui/appTag/AppTag';
import { useThemeStore } from '@/store/useThemeStore';
import { useStyles } from '@/theme/useStyles';
import type { TableResponse, TableStatus } from '@/api/types';
import { createBoundTableBannerStyles } from './BoundTableBanner.styles';

const POSTER_LIGHT_GRADIENTS: Record<TableStatus, readonly [string, string, string]> = {
  AVAILABLE: [
    'rgba(224, 231, 255, 0.95)',
    'rgba(219, 234, 254, 0.75)',
    'rgba(248, 250, 252, 0.96)',
  ],
  OCCUPIED: ['rgba(254, 243, 199, 0.95)', 'rgba(255, 237, 213, 0.78)', 'rgba(255, 251, 235, 0.96)'],
  RESERVED: ['rgba(204, 251, 241, 0.92)', 'rgba(224, 242, 254, 0.78)', 'rgba(248, 250, 252, 0.96)'],
  LOCKED: ['rgba(254, 226, 226, 0.95)', 'rgba(255, 228, 230, 0.80)', 'rgba(255, 241, 242, 0.96)'],
};

const POSTER_DARK_GRADIENTS: Record<TableStatus, readonly [string, string, string]> = {
  AVAILABLE: ['rgba(99, 102, 241, 0.28)', 'rgba(59, 130, 246, 0.16)', 'rgba(15, 23, 42, 0.72)'],
  OCCUPIED: ['rgba(245, 158, 11, 0.28)', 'rgba(234, 88, 12, 0.16)', 'rgba(15, 23, 42, 0.72)'],
  RESERVED: ['rgba(20, 184, 166, 0.28)', 'rgba(14, 165, 233, 0.16)', 'rgba(15, 23, 42, 0.72)'],
  LOCKED: ['rgba(239, 68, 68, 0.28)', 'rgba(244, 63, 94, 0.16)', 'rgba(15, 23, 42, 0.72)'],
};

interface BoundTableBannerProps {
  table: TableResponse;
  compact?: boolean;
  poster?: boolean;
  rightAction?: React.ReactNode;
}

const BoundTableBanner: React.FC<BoundTableBannerProps> = ({
  table,
  compact = false,
  poster = false,
  rightAction,
}) => {
  const { t } = useTranslation();
  const styles = useStyles(createBoundTableBannerStyles);
  const mode = useThemeStore(state => state.mode);
  const isDark = mode === 'dark';

  const isLocked = table.status === 'LOCKED';
  const isPaymentRequested = Boolean(table.paymentRequested);
  const statusLabel = isPaymentRequested ? t('table_detail.payment_badge') : table.statusLabel;
  const statusTone = isPaymentRequested
    ? 'error'
    : table.status === 'AVAILABLE'
    ? 'success'
    : table.status === 'OCCUPIED'
    ? 'warning'
    : isLocked
    ? 'error'
    : 'neutral';

  if (compact) {
    return (
      <View style={[styles.compactBar, isLocked && styles.bannerHeroLocked]}>
        <View style={styles.compactLeft}>
          <View style={[styles.compactCodePill, isLocked && styles.codeHeroBadgeLocked]}>
            <Text style={styles.compactCodeText} numberOfLines={1}>
              {table.code}
            </Text>
          </View>
          <View style={styles.compactTextWrap}>
            <AppText variant="body" weight="bold" numberOfLines={1}>
              {table.name}
            </AppText>
            <AppText variant="caption" color="secondary" numberOfLines={1}>
              {table.area} • {statusLabel}
            </AppText>
          </View>
        </View>
        {rightAction}
      </View>
    );
  }

  if (poster) {
    const gradientColors = isDark
      ? POSTER_DARK_GRADIENTS[table.status]
      : POSTER_LIGHT_GRADIENTS[table.status];
    const posterBorderToneStyle =
      table.status === 'OCCUPIED'
        ? styles.posterBorderOccupied
        : table.status === 'RESERVED'
        ? styles.posterBorderReserved
        : table.status === 'LOCKED'
        ? styles.posterBorderLocked
        : styles.posterBorderAvailable;
    const posterAccentTextStyle =
      table.status === 'OCCUPIED'
        ? styles.posterCodeOccupied
        : table.status === 'RESERVED'
        ? styles.posterCodeReserved
        : table.status === 'LOCKED'
        ? styles.posterCodeLocked
        : styles.posterCodeAvailable;

    return (
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.posterHero, posterBorderToneStyle]}>
        <View style={styles.posterDecorCircleTop} pointerEvents="none" />
        <View style={styles.posterDecorCircleBottom} pointerEvents="none" />

        <View style={styles.posterTopRow}>
          <View style={[styles.posterCaptionPill, isDark && styles.posterPillDark]}>
            <Text style={[styles.posterCodeCaption, isDark && styles.posterTextLight]}>
              {t('device_bind.table_badge_caption')}
            </Text>
          </View>
          <AppTag label={statusLabel} tone={statusTone} variant="soft" size="md" />
        </View>

        <View style={styles.posterCodeCenter}>
          <Text
            style={[styles.posterCodeText, posterAccentTextStyle, isDark && styles.posterTextLight]}
            numberOfLines={1}
            adjustsFontSizeToFit>
            {table.code}
          </Text>
        </View>

        <View style={[styles.posterGlassFooter, isDark && styles.posterGlassFooterDark]}>
          <Text
            style={[styles.posterTableName, isDark && styles.posterTextLight]}
            numberOfLines={2}>
            {table.name}
          </Text>
          <Text
            style={[styles.posterTableMeta, isDark && styles.posterTableMetaDark]}
            numberOfLines={1}>
            {table.area} • {t('table_detail.seats_count', { count: table.capacity })}
            {table.boundDeviceName ? ` • ${table.boundDeviceName}` : ''}
          </Text>
          {rightAction ? <View style={styles.posterActionWrap}>{rightAction}</View> : null}
        </View>
      </LinearGradient>
    );
  }

  return (
    <View style={[styles.bannerHero, isLocked && styles.bannerHeroLocked]}>
      <View style={[styles.codeHeroBadge, isLocked && styles.codeHeroBadgeLocked]}>
        <Text style={styles.codeHeroCaption}>{t('device_bind.table_badge_caption')}</Text>
        <Text style={styles.codeHeroText} numberOfLines={1}>
          {table.code}
        </Text>
      </View>

      <View style={styles.infoWrap}>
        <AppText variant="h1" numberOfLines={1}>
          {table.name}
        </AppText>
        <AppText variant="body" color="secondary" weight="semibold" numberOfLines={1}>
          {table.area} • {t('table_detail.seats_count', { count: table.capacity })}
        </AppText>
        <View style={styles.statusRow}>
          <AppTag label={statusLabel} tone={statusTone} variant="soft" size="sm" />
          {table.boundDeviceName ? (
            <AppTag label={table.boundDeviceName} tone="primary" variant="outline" size="sm" />
          ) : null}
        </View>
      </View>

      {rightAction}
    </View>
  );
};

BoundTableBanner.displayName = 'BoundTableBanner';

export default memo(BoundTableBanner);
