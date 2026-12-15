import React, { memo } from 'react';
import { Pressable, PressableProps, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { s } from '@/theme/Responsive';
import { BlurContainer, type BlurContainerProps } from '../blurContainer/BlurContainer';

export interface IconButtonProps
  extends Omit<PressableProps, 'children' | 'style'>,
    Pick<BlurContainerProps, 'tint' | 'intensity'> {
  onPress: () => void;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  blurStyle?: StyleProp<ViewStyle>;
}

export const IconButton = memo(
  ({
    children,
    onPress,
    tint,
    intensity,
    style,
    blurStyle,
    ...pressableProps
  }: IconButtonProps): React.ReactElement => (
    <Pressable onPress={onPress} style={style} accessibilityRole="button" {...pressableProps}>
      <BlurContainer tint={tint} intensity={intensity} style={[styles.container, blurStyle]}>
        {children}
      </BlurContainer>
    </Pressable>
  ),
);

const styles = StyleSheet.create({
  container: {
    borderRadius: s(9999),
    overflow: 'hidden',
    padding: s(10),
  },
});
