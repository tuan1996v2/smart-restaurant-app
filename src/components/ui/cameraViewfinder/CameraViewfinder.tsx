import React, { memo, useEffect } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { CameraView, type BarcodeScanningResult, type BarcodeSettings } from 'expo-camera';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withRepeat,
  withSequence,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { useStyles } from '@/theme/useStyles';
import { vs } from '@/theme/Responsive';
import createStyles, {
  DEFAULT_VIEWFINDER_HEIGHT,
  SCAN_FRAME_SIZE,
} from './CameraViewfinder.styles';

const BARCODE_SCANNER_SETTINGS: BarcodeSettings = {
  barcodeTypes: [
    'qr',
    'ean13',
    'ean8',
    'code128',
    'code39',
    'upc_a',
    'upc_e',
    'pdf417',
    'aztec',
    'datamatrix',
  ],
};

export interface CameraViewfinderProps {
  isScanning: boolean;
  flashEnabled?: boolean;
  height?: number;
  style?: StyleProp<ViewStyle>;
  barcodeScannerSettings?: BarcodeSettings;
  onBarcodeScanned?: (result: BarcodeScanningResult) => void;
}

const MAX_MARGIN_V = vs(16);

export const CameraViewfinder: React.FC<CameraViewfinderProps> = memo(
  ({
    isScanning,
    flashEnabled = false,
    height: targetHeight = DEFAULT_VIEWFINDER_HEIGHT,
    style,
    barcodeScannerSettings = BARCODE_SCANNER_SETTINGS,
    onBarcodeScanned,
  }) => {
    const styles = useStyles(createStyles);
    const opacity = useSharedValue(0);
    const height = useSharedValue(0);
    const scanLinePos = useSharedValue(0);

    useEffect(() => {
      opacity.value = withTiming(isScanning ? 1 : 0, { duration: 350 });
      height.value = withTiming(isScanning ? targetHeight : 0, { duration: 400 });

      if (isScanning) {
        scanLinePos.value = withRepeat(
          withSequence(withTiming(1, { duration: 2000 }), withTiming(0, { duration: 2000 })),
          -1,
          true,
        );
      } else {
        cancelAnimation(scanLinePos);
        scanLinePos.value = 0;
      }

      return () => {
        cancelAnimation(scanLinePos);
        cancelAnimation(opacity);
        cancelAnimation(height);
      };
    }, [isScanning, targetHeight, opacity, scanLinePos, height]);

    const containerStyle = useAnimatedStyle(() => ({
      opacity: opacity.value,
      height: height.value,
      marginVertical: interpolate(
        height.value,
        [0, targetHeight],
        [0, MAX_MARGIN_V],
        Extrapolation.CLAMP,
      ),
      transform: [{ scale: interpolate(opacity.value, [0, 1], [0.92, 1], Extrapolation.CLAMP) }],
    }));

    // GPU-only translateY thay cho top:'%' (tránh tính lại Yoga layout mỗi frame)
    const scanLineStyle = useAnimatedStyle(() => ({
      transform: [{ translateY: scanLinePos.value * SCAN_FRAME_SIZE }],
    }));

    return (
      <Animated.View style={[styles.cameraContainer, style, containerStyle]}>
        {isScanning ? (
          <CameraView
            style={styles.camera}
            facing="back"
            enableTorch={flashEnabled}
            barcodeScannerSettings={barcodeScannerSettings}
            onBarcodeScanned={onBarcodeScanned}
          />
        ) : null}
        <View style={styles.scannerOverlay} pointerEvents="none">
          <View style={styles.scannerFrame}>
            <Animated.View style={[styles.scanLine, scanLineStyle]} />
          </View>
        </View>
      </Animated.View>
    );
  },
);
