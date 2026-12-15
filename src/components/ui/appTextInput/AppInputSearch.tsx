import React, { memo, forwardRef, useCallback, useMemo, type ComponentRef } from 'react';
import {
  DimensionValue,
  StyleProp,
  StyleSheet,
  TextInput,
  TextStyle,
  TouchableOpacity,
  View,
  ViewStyle,
  TextInputProps,
} from 'react-native';
import { IconClose, IconSearch } from '@/assets/icon';
import { fs, ms, s } from '@/theme/Responsive';
import { useStyles } from '@/theme/useStyles';
import { useThemeStore } from '@/store/useThemeStore';
import { AppTheme, ThemeTokens } from '@/theme/Colors';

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
      ...rest
    } = props;

    const styles = useStyles(createStyles);
    const mode = useThemeStore(state => state.mode);
    const theme = ThemeTokens[mode];

    const handleClearText = useCallback(() => {
      onChangeText('');
    }, [onChangeText]);

    const resolvedContainerStyle = useMemo(
      () => [styles.container, width !== undefined ? { width } : undefined, containerStyle],
      [styles.container, width, containerStyle],
    );

    const iconStroke = stroke ?? theme.textMuted;
    const hasValue = Boolean(value && value.length > 0);

    return (
      <View style={resolvedContainerStyle}>
        {!right && <IconSearch stroke={iconStroke} fill={fill} />}

        <TextInput
          ref={ref}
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
          style={[styles.input, !right && styles.inputLeftIcon, inputStyle]}
          {...rest}
        />

        {showIconRemove && hasValue ? (
          <TouchableOpacity
            style={styles.buttonRemove}
            onPress={handleClearText}
            activeOpacity={0.7}
            hitSlop={CLEAR_HIT_SLOP}
            accessibilityRole="button"
            accessibilityLabel="Clear search">
            <IconClose width={s(16)} height={s(16)} fill={theme.textMuted} />
          </TouchableOpacity>
        ) : null}

        {right && (
          <TouchableOpacity
            onPress={onPressSearch}
            activeOpacity={0.7}
            style={styles.rightIcon}
            accessibilityRole="button"
            accessibilityLabel="Search">
            <IconSearch stroke={iconStroke} fill={fill} />
          </TouchableOpacity>
        )}
      </View>
    );
  },
);

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      height: ms(40),
      borderRadius: ms(32),
      paddingHorizontal: s(12),
      flexDirection: 'row',
      alignItems: 'center',
      borderColor: theme.border,
      borderWidth: 1,
      backgroundColor: theme.inputBg,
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
      padding: s(4),
      justifyContent: 'center',
      alignItems: 'center',
    },
    rightIcon: {
      paddingLeft: s(8),
    },
  });

export default memo(AppInputSearch);
