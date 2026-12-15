import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import useRenderLog from '@/hooks/useRenderLog';
import { s } from '@/theme/Responsive';
import { useStyles } from '@/theme/useStyles';
import createStyles from '../HomeScreen.styles';

export interface BentoCardProps {
  title: string;
  subtitle: string;
  icon: React.ElementType;
  badge?: string;
  color: string;
  onPress: () => void;
}

export const BentoCard = React.memo(
  ({ title, subtitle, icon: Icon, badge, color, onPress }: BentoCardProps) => {
    useRenderLog(`BentoCard[${title}]`);
    const styles = useStyles(createStyles);
    const iconBgStyle = useMemo(() => ({ backgroundColor: color + '15' }), [color]);
    const badgeBgStyle = useMemo(() => ({ backgroundColor: color + '15' }), [color]);
    const badgeTextStyle = useMemo(() => ({ color }), [color]);

    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.bentoCard, pressed && styles.bentoCardPressed]}>
        <View style={styles.cardTopRow}>
          <View style={[styles.iconBox, iconBgStyle]}>
            <Icon fill={color} width={s(20)} height={s(20)} />
          </View>
          {Boolean(badge) && (
            <View style={[styles.badgeBox, badgeBgStyle]}>
              <Text style={[styles.badgeText, badgeTextStyle]}>{badge}</Text>
            </View>
          )}
        </View>
        <View>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.cardSubtitle} numberOfLines={2}>
            {subtitle}
          </Text>
        </View>
      </Pressable>
    );
  },
);
