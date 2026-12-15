import React, { memo } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { vs } from '@/theme/Responsive';

export const FullOverlay = memo(({ style, ...props }: ViewProps) => (
  <View style={[styles.overlay, style]} {...props} />
));

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    marginTop: vs(15),
    marginBottom: vs(25),
  },
});
