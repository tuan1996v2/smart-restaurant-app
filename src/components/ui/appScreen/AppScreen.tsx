import React, { memo, useMemo } from 'react';
import { StatusBar, StatusBarStyle, StyleProp, ViewStyle } from 'react-native';
import { SafeAreaView, Edge, type SafeAreaViewProps } from 'react-native-safe-area-context';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';

const DEFAULT_EDGES: Edge[] = ['top', 'bottom'];

export interface AppScreenProps extends Omit<SafeAreaViewProps, 'edges' | 'style' | 'children'> {
  children: React.ReactNode;
  edges?: Edge[];
  style?: StyleProp<ViewStyle>;
  backgroundColor?: string;
  statusBarStyle?: StatusBarStyle;
}

const AppScreen = memo(
  ({
    children,
    edges = DEFAULT_EDGES,
    style,
    backgroundColor,
    statusBarStyle,
    ...rest
  }: AppScreenProps) => {
    const mode = useThemeStore(state => state.mode);
    const theme = ThemeTokens[mode];

    const finalBackgroundColor = backgroundColor || theme.background;
    const finalStatusBarStyle =
      statusBarStyle || (mode === 'dark' ? 'light-content' : 'dark-content');

    const containerStyle = useMemo(
      () => [{ flex: 1, backgroundColor: finalBackgroundColor }, style],
      [finalBackgroundColor, style],
    );

    return (
      <SafeAreaView edges={edges} style={containerStyle} mode="padding" {...rest}>
        <StatusBar barStyle={finalStatusBarStyle} />
        {children}
      </SafeAreaView>
    );
  },
);

export default AppScreen;
