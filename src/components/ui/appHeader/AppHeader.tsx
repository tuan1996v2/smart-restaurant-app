import React, { useCallback, useMemo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import NavigationService from '@/navigation/NavigationService';
import AppPress from '@/components/ui/appPress/AppPress';
import AppText from '@/components/ui/appText/AppText';
import { IconArrowLeft } from '@/assets/icon';
import { useStyles } from '@/theme/useStyles';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { s, vs } from '@/theme/Responsive';
import { createAppHeaderStyles } from './AppHeader.styles';

export interface AppHeaderProps {
  title: string;
  subtitle?: string;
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

  const topPaddingStyle = useMemo(
    () => ({ paddingTop: (safeTop ? insets.top : 0) + vs(8) }),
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
    <View style={[styles.container, bordered && styles.bordered, topPaddingStyle, style]}>
      <View style={styles.row}>
        {showBack ? (
          <View style={styles.leftSlot}>
            <AppPress onPress={handleBack} style={styles.backButton}>
              <IconArrowLeft width={s(20)} height={s(20)} fill={theme.text} />
            </AppPress>
          </View>
        ) : centerTitle ? (
          <View style={styles.leftSlot} />
        ) : null}

        <View style={[styles.titleSlot, centerTitle && styles.titleSlotCentered]}>
          <AppText variant="h3" numberOfLines={1}>
            {title}
          </AppText>
          {subtitle ? (
            <AppText variant="caption" color="secondary" numberOfLines={1}>
              {subtitle}
            </AppText>
          ) : null}
        </View>

        <View style={styles.rightSlot}>{rightComponent}</View>
      </View>
    </View>
  );
};

export default React.memo(AppHeader);
