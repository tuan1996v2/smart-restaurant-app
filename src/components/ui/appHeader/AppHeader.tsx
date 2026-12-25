import React, { useCallback, useMemo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import NavigationService from '@/navigation/NavigationService';
import AppPress from '@/components/ui/appPress/AppPress';
import AppText from '@/components/ui/appText/AppText';
import AppIcon from '@/components/ui/appIcon/AppIcon';
import { useStyles } from '@/theme/useStyles';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { ms, vs } from '@/theme/Responsive';
import { createAppHeaderStyles } from './AppHeader.styles';

const HEADER_GRADIENT_LIGHT = ['rgba(255, 255, 255, 0.96)', 'rgba(241, 245, 249, 0.88)'] as const;
const HEADER_GRADIENT_DARK = ['rgba(15, 23, 42, 0.96)', 'rgba(30, 41, 59, 0.88)'] as const;
const HEADER_GRADIENT_START = { x: 0, y: 0 } as const;
const HEADER_GRADIENT_END = { x: 1, y: 1 } as const;

export interface AppHeaderProps {
  title: string;
  subtitle?: string;
  badge?: string;
  showBack?: boolean;
  onBackPress?: () => void;
  rightComponent?: React.ReactNode;
  centerTitle?: boolean;
  bordered?: boolean;
  safeTop?: boolean;
  style?: StyleProp<ViewStyle>;
}

const AppHeader: React.FC<AppHeaderProps> = ({
  title,
  subtitle,
  badge,
  showBack = true,
  onBackPress,
  rightComponent,
  centerTitle = false,
  bordered = true,
  safeTop = true,
  style,
}) => {
  const styles = useStyles(createAppHeaderStyles);
  const insets = useSafeAreaInsets();
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const gradientColors = mode === 'dark' ? HEADER_GRADIENT_DARK : HEADER_GRADIENT_LIGHT;

  const topPaddingStyle = useMemo(
    () => ({ paddingTop: (safeTop ? insets.top : 0) + vs(6) }),
    [insets.top, safeTop],
  );

  const handleBack = useCallback(() => {
    if (onBackPress) {
      onBackPress();
    } else {
      NavigationService.back();
    }
  }, [onBackPress]);

  return (
    <LinearGradient
      colors={gradientColors}
      start={HEADER_GRADIENT_START}
      end={HEADER_GRADIENT_END}
      style={[styles.container, bordered && styles.bordered, topPaddingStyle, style]}>
      <View style={styles.row}>
        {showBack ? (
          <View style={styles.leftSlot}>
            <AppPress onPress={handleBack} style={styles.backButton} accessibilityLabel="Back">
              <AppIcon name="back" size={ms(19)} color={theme.text} strokeWidth={2.3} />
            </AppPress>
          </View>
        ) : centerTitle ? (
          <View style={styles.leftSlot} />
        ) : null}

        <View style={[styles.titleSlot, centerTitle && styles.titleSlotCentered]}>
          <View style={[styles.titleRow, centerTitle && styles.titleRowCentered]}>
            <AppText variant="h3" numberOfLines={1} style={styles.titleText}>
              {title}
            </AppText>
            {badge ? (
              <View style={styles.titleBadge}>
                <AppText variant="caption" weight="bold" color="inverted" numberOfLines={1}>
                  {badge}
                </AppText>
              </View>
            ) : null}
          </View>
          {subtitle ? (
            <AppText variant="caption" color="secondary" numberOfLines={1}>
              {subtitle}
            </AppText>
          ) : null}
        </View>

        <View style={styles.rightSlot}>{rightComponent}</View>
      </View>
    </LinearGradient>
  );
};

export default React.memo(AppHeader);
