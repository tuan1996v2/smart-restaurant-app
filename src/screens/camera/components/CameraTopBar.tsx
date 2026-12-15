import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import type {
  CameraRatio,
  CameraType,
  FlashMode,
  FocusMode,
  VideoQuality,
  VideoStabilization,
} from 'expo-camera';
import { fs, s, vs } from '@/theme/Responsive';
import type { CameraMode } from './CameraModeSelector';
import {
  BackArrowIcon,
  FlashIcon,
  GridIcon,
  MicIcon,
  SlidersIcon,
  TimerIcon,
  TorchIcon,
} from '../icons/CameraIcons';

export type TimerSeconds = 0 | 3 | 10;

interface Props {
  facing: CameraType;
  mode: CameraMode;
  flash: FlashMode;
  enableTorch: boolean;
  timerSeconds: TimerSeconds;
  showGrid: boolean;
  showSettings: boolean;
  ratio: CameraRatio;
  videoQuality: VideoQuality;
  videoStabilization: VideoStabilization;
  autofocus: FocusMode;
  muted: boolean;
  mirrorFront: boolean;
  shutterSound: boolean;
  disabled?: boolean;
  onClose: () => void;
  onCycleFlash: () => void;
  onToggleTorch: () => void;
  onCycleTimer: () => void;
  onToggleGrid: () => void;
  onToggleSettings: () => void;
  onChangeRatio: (ratio: CameraRatio) => void;
  onChangeVideoQuality: (quality: VideoQuality) => void;
  onChangeStabilization: (mode: VideoStabilization) => void;
  onChangeAutofocus: (mode: FocusMode) => void;
  onToggleMute: () => void;
  onToggleMirrorFront: () => void;
  onToggleShutterSound: () => void;
}

const RATIOS: CameraRatio[] = ['4:3', '16:9', '1:1'];
const QUALITIES: Array<{ value: VideoQuality; label: string }> = [
  { value: '2160p', label: '4K' },
  { value: '1080p', label: '1080p' },
  { value: '720p', label: '720p' },
];
const STABILIZATIONS: Array<{ value: VideoStabilization; label: string }> = [
  { value: 'auto', label: 'Auto' },
  { value: 'cinematic', label: 'Cine' },
  { value: 'standard', label: 'Std' },
  { value: 'off', label: 'Off' },
];

export const CameraTopBar = React.memo(function CameraTopBar({
  facing,
  mode,
  flash,
  enableTorch,
  timerSeconds,
  showGrid,
  showSettings,
  ratio,
  videoQuality,
  videoStabilization,
  autofocus,
  muted,
  mirrorFront,
  shutterSound,
  disabled,
  onClose,
  onCycleFlash,
  onToggleTorch,
  onCycleTimer,
  onToggleGrid,
  onToggleSettings,
  onChangeRatio,
  onChangeVideoQuality,
  onChangeStabilization,
  onChangeAutofocus,
  onToggleMute,
  onToggleMirrorFront,
  onToggleShutterSound,
}: Props) {
  const isFlashActive = flash !== 'off';
  const flashColor = isFlashActive ? '#FFD60A' : '#FFFFFF';

  return (
    <View style={styles.wrapper} pointerEvents="box-none">
      {/* Main Top Pill Row */}
      <View style={styles.topRow} pointerEvents="box-none">
        <Pressable style={styles.circleBtn} onPress={onClose} disabled={disabled} hitSlop={8}>
          <BlurView intensity={35} tint="dark" style={styles.circleBlur}>
            <BackArrowIcon size={20} />
          </BlurView>
        </Pressable>

        <BlurView intensity={40} tint="dark" style={styles.centerPill}>
          {/* Flash */}
          <Pressable style={styles.pillBtn} onPress={onCycleFlash} disabled={disabled} hitSlop={6}>
            <FlashIcon size={18} color={flashColor} mode={flash} />
            {flash !== 'off' && (
              <Text style={[styles.badgeText, { color: flashColor }]}>
                {flash === 'auto' ? 'A' : flash === 'screen' ? 'SCR' : 'ON'}
              </Text>
            )}
          </Pressable>

          {/* Torch (Back camera only) */}
          {facing === 'back' && (
            <Pressable
              style={styles.pillBtn}
              onPress={onToggleTorch}
              disabled={disabled}
              hitSlop={6}>
              <TorchIcon
                size={18}
                color={enableTorch ? '#FFD60A' : '#FFFFFF'}
                active={enableTorch}
              />
            </Pressable>
          )}

          {/* Countdown Timer (Photo mode) */}
          {mode === 'photo' && (
            <Pressable
              style={styles.pillBtn}
              onPress={onCycleTimer}
              disabled={disabled}
              hitSlop={6}>
              <TimerIcon size={18} color={timerSeconds > 0 ? '#FFD60A' : '#FFFFFF'} />
              {timerSeconds > 0 && (
                <Text style={[styles.badgeText, styles.badgeActive]}>{timerSeconds}s</Text>
              )}
            </Pressable>
          )}

          {/* Rule of Thirds Grid */}
          <Pressable style={styles.pillBtn} onPress={onToggleGrid} disabled={disabled} hitSlop={6}>
            <GridIcon size={18} color={showGrid ? '#FFD60A' : '#FFFFFF'} />
          </Pressable>

          {/* More Settings */}
          <Pressable
            style={[styles.pillBtn, showSettings && styles.pillBtnActive]}
            onPress={onToggleSettings}
            disabled={disabled}
            hitSlop={6}>
            <SlidersIcon size={18} color={showSettings ? '#FFD60A' : '#FFFFFF'} />
          </Pressable>
        </BlurView>

        {/* Quick Mic Pill in Video Mode or Spacer */}
        {mode === 'video' ? (
          <Pressable
            style={styles.circleBtn}
            onPress={onToggleMute}
            disabled={disabled}
            hitSlop={8}>
            <BlurView intensity={35} tint="dark" style={styles.circleBlur}>
              <MicIcon size={18} muted={muted} />
            </BlurView>
          </Pressable>
        ) : (
          <View style={styles.spacer} />
        )}
      </View>

      {/* Expandable Quick Settings Sheet */}
      {showSettings && (
        <BlurView intensity={65} tint="dark" style={styles.settingsCard}>
          {Platform.OS === 'android' && (
            <View style={styles.settingRow}>
              <Text style={styles.settingLabel}>Tỉ lệ khung</Text>
              <View style={styles.chipGroup}>
                {RATIOS.map(r => (
                  <Pressable
                    key={r}
                    style={[styles.chip, ratio === r && styles.chipActive]}
                    onPress={() => onChangeRatio(r)}>
                    <Text style={[styles.chipText, ratio === r && styles.chipTextActive]}>{r}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Video</Text>
            <View style={styles.chipGroup}>
              {QUALITIES.map(q => (
                <Pressable
                  key={q.value}
                  style={[styles.chip, videoQuality === q.value && styles.chipActive]}
                  onPress={() => onChangeVideoQuality(q.value)}>
                  <Text
                    style={[styles.chipText, videoQuality === q.value && styles.chipTextActive]}>
                    {q.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Chống rung</Text>
            <View style={styles.chipGroup}>
              {STABILIZATIONS.map(st => (
                <Pressable
                  key={st.value}
                  style={[styles.chip, videoStabilization === st.value && styles.chipActive]}
                  onPress={() => onChangeStabilization(st.value)}>
                  <Text
                    style={[
                      styles.chipText,
                      videoStabilization === st.value && styles.chipTextActive,
                    ]}>
                    {st.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {Platform.OS === 'ios' && (
            <View style={styles.settingRow}>
              <Text style={styles.settingLabel}>Lấy nét</Text>
              <View style={styles.chipGroup}>
                <Pressable
                  style={[styles.chip, autofocus === 'off' && styles.chipActive]}
                  onPress={() => onChangeAutofocus('off')}>
                  <Text style={[styles.chipText, autofocus === 'off' && styles.chipTextActive]}>
                    Tự động
                  </Text>
                </Pressable>
                <Pressable
                  style={[styles.chip, autofocus === 'on' && styles.chipActive]}
                  onPress={() => onChangeAutofocus('on')}>
                  <Text style={[styles.chipText, autofocus === 'on' && styles.chipTextActive]}>
                    Khoá nét
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          <View style={[styles.settingRow, styles.togglesRow]}>
            <Pressable
              style={[styles.chip, mirrorFront && styles.chipActive]}
              onPress={onToggleMirrorFront}>
              <Text style={[styles.chipText, mirrorFront && styles.chipTextActive]}>
                Lật ảnh Selfie
              </Text>
            </Pressable>

            <Pressable
              style={[styles.chip, shutterSound && styles.chipActive]}
              onPress={onToggleShutterSound}>
              <Text style={[styles.chipText, shutterSound && styles.chipTextActive]}>
                Âm chụp: {shutterSound ? 'Bật' : 'Tắt'}
              </Text>
            </Pressable>
          </View>
        </BlurView>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: s(16),
    paddingTop: vs(8),
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  circleBtn: {
    width: s(40),
    height: s(40),
    borderRadius: s(20),
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  circleBlur: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 15, 18, 0.45)',
  },
  spacer: {
    width: s(40),
  },
  centerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(6),
    paddingHorizontal: s(12),
    height: s(40),
    borderRadius: s(20),
    overflow: 'hidden',
    backgroundColor: 'rgba(15, 15, 18, 0.45)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(3),
    paddingHorizontal: s(7),
    paddingVertical: vs(5),
    borderRadius: s(14),
  },
  pillBtnActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  badgeText: {
    fontSize: fs(10),
    fontWeight: '700',
  },
  badgeActive: {
    color: '#FFD60A',
  },
  settingsCard: {
    marginTop: vs(10),
    borderRadius: s(18),
    padding: s(12),
    gap: vs(10),
    overflow: 'hidden',
    backgroundColor: 'rgba(15, 15, 18, 0.72)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: s(8),
  },
  togglesRow: {
    justifyContent: 'flex-start',
    paddingTop: vs(2),
  },
  settingLabel: {
    color: 'rgba(255, 255, 255, 0.75)',
    fontSize: fs(12),
    fontWeight: '600',
  },
  chipGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(6),
  },
  chip: {
    paddingHorizontal: s(10),
    paddingVertical: vs(5),
    borderRadius: s(12),
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  chipActive: {
    backgroundColor: 'rgba(255, 214, 10, 0.22)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#FFD60A',
  },
  chipText: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: fs(11),
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FFD60A',
    fontWeight: '700',
  },
});
