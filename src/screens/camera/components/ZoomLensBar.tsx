import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import type { LensInfo } from 'expo-camera';
import { fs, s, vs } from '@/theme/Responsive';

interface Props {
  zoom: number;
  selectedLens?: string;
  availableLenses: LensInfo[];
  onSelectZoom: (zoom: number, lensDeviceType?: string) => void;
}

const ULTRAWIDE_TYPE = 'AVCaptureDeviceTypeBuiltInUltraWideCamera';
const WIDE_TYPE = 'AVCaptureDeviceTypeBuiltInWideAngleCamera';
const TELEPHOTO_TYPE = 'AVCaptureDeviceTypeBuiltInTelephotoCamera';

export const ZoomLensBar = React.memo(function ZoomLensBar({
  zoom,
  selectedLens,
  availableLenses,
  onSelectZoom,
}: Props) {
  const ultraWide = availableLenses.find(l => l.deviceType === ULTRAWIDE_TYPE);
  const wide = availableLenses.find(l => l.deviceType === WIDE_TYPE);
  const telephoto = availableLenses.find(l => l.deviceType === TELEPHOTO_TYPE);

  const isUltraWideActive = Boolean(
    ultraWide && selectedLens === ultraWide.deviceType && zoom === 0,
  );
  const isTeleActive = Boolean(telephoto && selectedLens === telephoto.deviceType && zoom === 0);

  // Format expo-camera normalized zoom (0..1) into an approximate display multiplier (1.0x .. 10.0x)
  const displayMultiplier = (1 + zoom * 9).toFixed(1).replace(/\.0$/, '');

  const presets: Array<{
    key: string;
    label: string;
    active: boolean;
    onPress: () => void;
  }> = [];

  if (ultraWide) {
    presets.push({
      key: '0.5',
      label: isUltraWideActive ? '0.5×' : '.5',
      active: isUltraWideActive,
      onPress: () => onSelectZoom(0, ultraWide.deviceType),
    });
  }

  const isDefault1x = !isUltraWideActive && !isTeleActive && zoom < 0.08;
  const isCustomDigitalZoom = !isUltraWideActive && !isTeleActive && zoom >= 0.08;

  presets.push({
    key: '1x',
    label: isDefault1x ? '1×' : '1',
    active: isDefault1x,
    onPress: () => onSelectZoom(0, wide?.deviceType),
  });

  if (telephoto) {
    presets.push({
      key: 'tele',
      label: isTeleActive ? '3×' : '3',
      active: isTeleActive,
      onPress: () => onSelectZoom(0, telephoto.deviceType),
    });
  } else {
    const is2x = !isUltraWideActive && zoom >= 0.1 && zoom < 0.35;
    presets.push({
      key: '2x',
      label: is2x ? `${displayMultiplier}×` : '2',
      active: is2x,
      onPress: () => onSelectZoom(0.12, wide?.deviceType),
    });
  }

  const is5x = !isUltraWideActive && !isTeleActive && zoom >= 0.35;
  presets.push({
    key: '5x',
    label: is5x
      ? `${displayMultiplier}×`
      : isCustomDigitalZoom && !telephoto && zoom >= 0.35
      ? `${displayMultiplier}×`
      : '5',
    active: is5x,
    onPress: () => onSelectZoom(0.45, wide?.deviceType),
  });

  return (
    <View style={styles.wrapper}>
      <BlurView intensity={40} tint="dark" style={styles.pill}>
        {presets.map(preset => (
          <Pressable
            key={preset.key}
            style={[styles.item, preset.active && styles.itemActive]}
            onPress={preset.onPress}
            hitSlop={6}>
            <Text style={[styles.label, preset.active && styles.labelActive]}>{preset.label}</Text>
          </Pressable>
        ))}
      </BlurView>
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    marginBottom: vs(12),
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(6),
    paddingHorizontal: s(6),
    paddingVertical: s(4),
    borderRadius: s(20),
    overflow: 'hidden',
    backgroundColor: 'rgba(15, 15, 18, 0.45)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  item: {
    minWidth: s(32),
    height: s(32),
    borderRadius: s(16),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: s(6),
  },
  itemActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  label: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: fs(12),
    fontWeight: '600',
  },
  labelActive: {
    color: '#FFD60A',
    fontWeight: '700',
  },
});
