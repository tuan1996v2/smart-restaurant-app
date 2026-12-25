import React, { memo, forwardRef, useCallback, useMemo, type ComponentRef } from 'react';
import {
  DimensionValue,
  StyleProp,
  StyleSheet,
  TextInput,
  TextStyle,
  TouchableOpacity,
  ViewStyle,
  TextInputProps,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import AppIcon from '@/components/ui/appIcon/AppIcon';
import { fs, ms, s } from '@/theme/Responsive';
import { useStyles } from '@/theme/useStyles';
import { useThemeStore } from '@/store/useThemeStore';
import { AppTheme, ThemeTokens } from '@/theme/Colors';
import { Radius, Shadows } from '@/theme/Tokens';

export interface AppInputSearchProps extends Omit<TextInputProps, 'onChangeText'> {
  onChangeText: (v: string) => void;
  onPressSearch?: () => void;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
  stroke?: string;
  fill?: string;
  right?: boolean;
  width?: DimensionValue;
  showIconRemove?: boolean;
}

const NOOP = () => {};
const CLEAR_HIT_SLOP = { top: 10, bottom: 10, left: 10, right: 10 };
const SEARCH_GLASS_LIGHT = ['rgba(255, 255, 255, 0.90)', 'rgba(241, 245, 249, 0.78)'] as const;
const SEARCH_GLASS_DARK = ['rgba(30, 41, 59, 0.85)', 'rgba(15, 23, 42, 0.78)'] as const;
const SEARCH_GLASS_START = { x: 0, y: 0 } as const;
const SEARCH_GLASS_END = { x: 1, y: 1 } as const;

const AppInputSearch = forwardRef<ComponentRef<typeof TextInput>, AppInputSearchProps>(
  (props, ref) => {
    const {
      onChangeText,
      onPressSearch,
      placeholder = 'Tìm kiếm...',
      value,
      onPressIn = NOOP,
      containerStyle,
      inputStyle,
      editable = true,
      width,
      right = false,
      stroke,
      fill,
      onSubmitEditing,
      showIconRemove = true,
      keyboardType = 'default',
      style,
      ...rest
    } = props;

    const styles = useStyles(createStyles);
    const mode = useThemeStore(state => state.mode);
    const theme = ThemeTokens[mode];
    const glassColors = mode === 'dark' ? SEARCH_GLASS_DARK : SEARCH_GLASS_LIGHT;

    const handleClearText = useCallback(() => {
      onChangeText('');
    }, [onChangeText]);

    const resolvedContainerStyle = useMemo(
      () => [styles.container, width !== undefined ? { width } : undefined, containerStyle],
      [styles.container, width, containerStyle],
    );

    const iconColor = stroke ?? fill ?? theme.textSecondary;
    const hasValue = Boolean(value && value.length > 0);

    return (
      <LinearGradient
        colors={glassColors}
        start={SEARCH_GLASS_START}
        end={SEARCH_GLASS_END}
        style={resolvedContainerStyle}>
        {!right && <AppIcon name="search" size={ms(17)} color={iconColor} strokeWidth={2.1} />}

        <TextInput
          ref={ref}
          {...rest}
          value={value}
          keyboardType={keyboardType}
          maxLength={255}
          onPressIn={onPressIn}
          placeholder={placeholder}
          placeholderTextColor={theme.textMuted}
          onChangeText={onChangeText}
          editable={editable}
          onSubmitEditing={onSubmitEditing}
          allowFontScaling={false}
          style={[styles.input, !right && styles.inputLeftIcon, inputStyle, style]}
        />

        {showIconRemove && hasValue ? (
          <TouchableOpacity
            style={styles.buttonRemove}
            onPress={handleClearText}
            activeOpacity={0.7}
            hitSlop={CLEAR_HIT_SLOP}
            accessibilityRole="button"
            accessibilityLabel="Clear search">
            <AppIcon name="close" size={ms(13)} color={theme.textSecondary} strokeWidth={2.4} />
          </TouchableOpacity>
        ) : null}

        {right && (
          <TouchableOpacity
            onPress={onPressSearch}
            activeOpacity={0.7}
            style={styles.rightIcon}
            accessibilityRole="button"
            accessibilityLabel="Search">
            <AppIcon name="search" size={ms(17)} color={iconColor} strokeWidth={2.1} />
          </TouchableOpacity>
        )}
      </LinearGradient>
    );
  },
);

const createStyles = (theme: AppTheme) => {
  const isDark = theme.mode === 'dark';

  return StyleSheet.create({
    container: {
      height: ms(42),
      borderRadius: Radius.full,
      paddingHorizontal: s(13),
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(148, 163, 184, 0.24)',
      backgroundColor: theme.glassBg,
      ...Shadows.sm,
    },
    input: {
      flex: 1,
      fontWeight: '500',
      color: theme.text,
      fontSize: fs(14),
      paddingVertical: 0,
      height: '100%',
    },
    inputLeftIcon: {
      marginLeft: s(8),
    },
    buttonRemove: {
      width: ms(22),
      height: ms(22),
      borderRadius: Radius.full,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(15, 23, 42, 0.08)',
      justifyContent: 'center',
      alignItems: 'center',
      marginLeft: s(4),
    },
    rightIcon: {
      paddingLeft: s(8),
    },
  });
};

export default memo(AppInputSearch);
