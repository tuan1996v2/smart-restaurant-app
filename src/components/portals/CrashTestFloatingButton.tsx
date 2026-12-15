import React, { memo, useCallback, useMemo } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { runOnJS } from 'react-native-worklets';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { IconAlert } from '@/assets/icon';
import { IS_DEV } from '@/env';
import { observability } from '@/libs/observability';
import { s } from '@/theme/Responsive';
import { useStyles } from '@/theme/useStyles';
import { useAlertStore } from '@/components/ui/alert/useAlertStore';
import { useOverlayVisibility } from '@/store/useDevOverlayStore';
import { createStyles } from './CrashTestFloatingButton.styles';

const CrashTestFloatingButtonInner: React.FC = () => {
  const styles = useStyles(createStyles);
  const showAlert = useAlertStore(state => state.showAlert);
  const showToast = useAlertStore(state => state.showToast);

  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);

  const handleOpenCrashMenu = useCallback(() => {
    showAlert({
      title: 'Giả lập Crash & Tracking',
      content:
        'Chọn loại lỗi muốn kích nổ để kiểm tra Firebase Crashlytics, Firebase Analytics và Local Flight Recorder:',
      buttons: [
        {
          text: 'Native Crash (Crashlytics)',
          style: 'destructive',
          onPress: () => {
            observability.triggerNativeCrash();
          },
        },
        {
          text: 'JS Fatal Crash',
          style: 'destructive',
          onPress: () => {
            observability.triggerJsFatalCrash();
          },
        },
        {
          text: 'Non-Fatal Error (Không văng app)',
          onPress: () => {
            observability.testNonFatalError();
            showToast('Đã ghi Non-Fatal Error vào Crashlytics & Flight Recorder!', 'success');
          },
        },
        {
          text: 'Huỷ',
          style: 'cancel',
        },
      ],
    });
  }, [showAlert, showToast]);

  const composedGesture = useMemo(() => {
    const panGesture = Gesture.Pan()
      .onStart(() => {
        'worklet';
        startX.value = translateX.value;
        startY.value = translateY.value;
      })
      .onUpdate(event => {
        'worklet';
        translateX.value = startX.value + event.translationX;
        translateY.value = startY.value + event.translationY;
      });

    const tapGesture = Gesture.Tap().onEnd(() => {
      'worklet';
      runOnJS(handleOpenCrashMenu)();
    });

    return Gesture.Exclusive(panGesture, tapGesture);
  }, [startX, startY, translateX, translateY, handleOpenCrashMenu]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }, { translateY: translateY.value }],
  }));

  return (
    <Animated.View style={[styles.wrapper, animatedStyle]}>
      <GestureDetector gesture={composedGesture}>
        <Animated.View style={styles.container}>
          <View style={styles.iconWrapper}>
            <IconAlert width={s(14)} height={s(14)} fill="#EF4444" />
          </View>
          <Text style={styles.labelText}>CRASH</Text>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
};

export const CrashTestFloatingButton: React.FC = memo(() => {
  const isVisible = useOverlayVisibility('crashButton');
  if ((!__DEV__ && !IS_DEV) || !isVisible) {
    return null;
  }

  return <CrashTestFloatingButtonInner />;
});

export default CrashTestFloatingButton;
