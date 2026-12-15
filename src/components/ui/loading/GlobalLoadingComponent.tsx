/* eslint-disable react-native/no-unused-styles */
import React, { memo } from 'react';
import { View, StyleSheet, ActivityIndicator, Text } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useLoadingStore } from '@/store/useLoadingStore';
import { ms, fs } from '@/theme/Responsive';
import { useStyles } from '@/theme/useStyles';
import { AppTheme } from '@/theme/Colors';

const GlobalLoadingComponent = () => {
  const isLoading = useLoadingStore(state => state.isLoading);
  const message = useLoadingStore(state => state.message);
  const styles = useStyles(createStyles);

  if (!isLoading) return null;

  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(200)}
      style={styles.container}
      pointerEvents="auto">
      <View style={styles.content}>
        <ActivityIndicator size="large" color="#FFFFFF" />
        {message ? <Text style={styles.text}>{message}</Text> : null}
      </View>
    </Animated.View>
  );
};

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      ...StyleSheet.absoluteFill,
      backgroundColor: 'rgba(0, 0, 0, 0.4)',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 9999,
    },
    content: {
      padding: ms(20),
      backgroundColor: 'rgba(0, 0, 0, 0.75)',
      borderRadius: ms(10),
      alignItems: 'center',
    },
    text: {
      marginTop: ms(10),
      color: theme.textInverted,
      fontSize: fs(14),
      textAlign: 'center',
    },
  });

export default memo(GlobalLoadingComponent);
