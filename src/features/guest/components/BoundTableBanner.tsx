import React, { memo } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppText from '@/components/ui/appText/AppText';
import AppTag from '@/components/ui/appTag/AppTag';
import { useThemeStore } from '@/store/useThemeStore';
import { useStyles } from '@/theme/useStyles';
import type { TableResponse } from '@/api/types';
import { createBoundTableBannerStyles } from './BoundTableBanner.styles';

interface BoundTableBannerProps {
  table: TableResponse;
  compact?: boolean;
  rightAction?: React.ReactNode;
}

const BoundTableBanner: React.FC<BoundTableBannerProps> = ({
  table,
  compact = false,
  rightAction,
}) => {
  const { t } = useTranslation();
  const styles = useStyles(createBoundTableBannerStyles);
  useThemeStore(state => state.mode);

  const isLocked = table.status === 'LOCKED';
  const statusTone =
    table.status === 'AVAILABLE'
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
              {table.area} • {table.statusLabel}
            </AppText>
          </View>
        </View>
        {rightAction}
      </View>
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
          <AppTag label={table.statusLabel} tone={statusTone} variant="soft" size="sm" />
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
