import { BlurView } from 'expo-blur';
import React, { memo } from 'react';
import { Platform, StyleSheet, View, type ViewProps } from 'react-native';

export interface BlurContainerProps extends ViewProps {
  tint?: 'dark' | 'light';
  intensity?: number;
}

export const BlurContainer = memo(
  ({ tint = 'dark', intensity = 50, style, children, ...props }: BlurContainerProps) => {
    if (Platform.OS === 'ios') {
      return (
        <View style={style} {...props}>
          <BlurView style={StyleSheet.absoluteFill} intensity={intensity} tint={tint} />
          {children}
        </View>
      );
    }

    const bgStyle = tint === 'dark' ? styles.dark : styles.light;
    return (
      <View style={[bgStyle, style]} {...props}>
        {children}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  dark: {
    backgroundColor: 'rgba(0,0,0,0.8)',
  },
  light: {
    backgroundColor: 'rgba(255,255,255,0.8)',
  },
});
