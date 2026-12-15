import React, { memo, useCallback, useEffect, useState } from 'react';
import { Modal, View, StyleSheet, Pressable, Text } from 'react-native';
import { useAlertStore } from './useAlertStore';
import Animated, {
  cancelAnimation,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { runOnJS } from 'react-native-worklets';
import { useStyles } from '@/theme/useStyles';
import createStyles from './CustomAlert.styles';

const CustomAlert = memo(() => {
  const styles = useStyles(createStyles);
  const { visible, title, content, buttons, icon } = useAlertStore(state => state.alert);
  const hideAlert = useAlertStore(state => state.hideAlert);
  const clearAlertData = useAlertStore(state => state.clearAlertData);

  const [mounted, setMounted] = useState(false);
  const scale = useSharedValue(0.9);
  const opacity = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const handleExitComplete = useCallback(() => {
    setMounted(false);
    clearAlertData();
  }, [clearAlertData]);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      scale.value = withSpring(1, { damping: 15, stiffness: 120 });
      opacity.value = withTiming(1, { duration: 220 });
    } else if (mounted) {
      scale.value = withTiming(0.9, { duration: 160 });
      opacity.value = withTiming(0, { duration: 160 }, finished => {
        if (finished) {
          runOnJS(handleExitComplete)();
        }
      });
    }
  }, [visible, mounted, opacity, scale, handleExitComplete]);

  useEffect(
    () => () => {
      cancelAnimation(scale);
      cancelAnimation(opacity);
    },
    [scale, opacity],
  );

  if (!mounted && !visible) return null;

  return (
    <Modal visible={mounted || visible} transparent hardwareAccelerated onRequestClose={hideAlert}>
      <View style={styles.container}>
        <Animated.View style={[styles.overlay, overlayStyle]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={hideAlert} />
        </Animated.View>

        <Animated.View style={[styles.alertBox, animatedStyle]}>
          <View style={styles.contentContainer}>
            {Boolean(icon) && <View style={styles.iconWrap}>{icon}</View>}
            {Boolean(title) && <Text style={styles.title}>{title}</Text>}
            {Boolean(content) && <Text style={styles.content}>{content}</Text>}
          </View>

          <View style={[styles.footer, buttons.length > 2 && styles.footerVertical]}>
            {buttons.map((btn, i) => {
              const isVertical = buttons.length > 2;
              const isLast = i === buttons.length - 1;
              const isDestructive = btn.style === 'destructive';
              const isCancel = btn.style === 'cancel';

              return (
                <Pressable
                  key={`${btn.text}-${i}`}
                  onPress={() => {
                    btn.onPress?.();
                    hideAlert();
                  }}
                  style={({ pressed }) => [
                    styles.button,
                    isVertical && styles.buttonVertical,
                    !isLast && (isVertical ? styles.borderBottom : styles.borderRight),
                    pressed && styles.buttonPressed,
                  ]}>
                  <Text
                    style={[
                      styles.btnText,
                      isCancel && styles.cancelBtnText,
                      isDestructive && styles.destructiveBtnText,
                    ]}>
                    {btn.text}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
});

export default CustomAlert;
