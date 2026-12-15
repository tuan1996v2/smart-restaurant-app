import React, { useCallback } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import type { CameraType } from 'expo-camera';
import { s } from '@/theme/Responsive';
import { FlipCameraIcon } from '../icons/FlipCameraIcon';

interface Props {
  facing: CameraType;
  setFacing: (facing: CameraType) => void;
}

export function CameraSelectorButton({ facing, setFacing }: Props): React.ReactElement {
  const rotation = useSharedValue(0);

  const handleFlip = useCallback(() => {
    rotation.value = withSpring(rotation.value + 180, {
      damping: 15,
      stiffness: 150,
    });
    setFacing(facing === 'back' ? 'front' : 'back');
  }, [facing, setFacing, rotation]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <Pressable onPress={handleFlip} style={styles.button}>
      <Animated.View style={[styles.iconContainer, animatedStyle]}>
        <FlipCameraIcon size={22} color="white" />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    padding: s(4),
  },
  iconContainer: {
    width: s(44),
    height: s(44),
    borderRadius: s(22),
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
