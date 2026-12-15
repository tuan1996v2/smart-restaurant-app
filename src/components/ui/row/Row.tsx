import React, { memo } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { s } from '@/theme/Responsive';

export const Row = memo(({ style, ...props }: ViewProps) => (
  <View style={[styles.row, style]} {...props} />
));

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    paddingHorizontal: s(15),
    gap: s(15),
  },
});
