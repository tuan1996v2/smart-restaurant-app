import { useIsFocused } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import {
  type CameraRatio,
  type CameraType,
  type CameraView as ExpoCameraView,
  type FlashMode,
  type FocusMode,
  type LensInfo,
  type VideoQuality,
  type VideoStabilization,
  useCameraPermissions,
  useMicrophonePermissions,
} from 'expo-camera';
import * as MediaLibrary from 'expo-media-library';
import NavigationService from '@/navigation/NavigationService';
import { RecordingTimer } from '@/components/ui/recordingTimer/RecordingTimer';
import { fs, s, vs } from '@/theme/Responsive';
import { CameraModeSelector, type CameraMode } from '../components/CameraModeSelector';
import { CameraSelectorButton } from '../components/CameraSelectorButton';
import { CameraTopBar, type TimerSeconds } from '../components/CameraTopBar';
import { CameraView } from '../components/CameraView';
import { CaptureButton } from '../components/CaptureButton';
import { LastMediaThumbnail, type LastMediaThumbnailRef } from '../components/LastMediaThumbnail';
import { ZoomLensBar } from '../components/ZoomLensBar';
import { useIsActive } from '../hooks/useIsActive';
import { useSafeAreaPadding } from '../hooks/useSafeAreaPadding';
import { CameraIcon } from '../icons/CameraIcon';

const BACK_FLASH_ORDER: FlashMode[] = ['off', 'auto', 'on'];
const FRONT_FLASH_ORDER: FlashMode[] = ['off', 'auto', 'on', 'screen'];
const TIMER_ORDER: TimerSeconds[] = [0, 3, 10];

export function CameraScreen() {
  const isAppActive = useIsActive();
  const isScreenFocused = useIsFocused();
  const safePadding = useSafeAreaPadding();
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [microphonePermission, requestMicrophonePermission] = useMicrophonePermissions();

  const [mode, setMode] = useState<CameraMode>('photo');
  const [facing, setFacing] = useState<CameraType>('back');
  const [flash, setFlash] = useState<FlashMode>('off');
  const [enableTorch, setEnableTorch] = useState(false);
  const [zoom, setZoom] = useState(0);
  const [selectedLens, setSelectedLens] = useState<string | undefined>(undefined);
  const [availableLenses, setAvailableLenses] = useState<LensInfo[]>([]);

  const [showGrid, setShowGrid] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState<TimerSeconds>(0);
  const [countdown, setCountdown] = useState<number | null>(null);

  const [ratio, setRatio] = useState<CameraRatio>('4:3');
  const [videoQuality, setVideoQuality] = useState<VideoQuality>('1080p');
  const [videoStabilization, setVideoStabilization] = useState<VideoStabilization>('auto');
  const [autofocus, setAutofocus] = useState<FocusMode>('off');
  const [muted, setMuted] = useState(false);
  const [mirrorFront, setMirrorFront] = useState(true);
  const [shutterSound, setShutterSound] = useState(true);
  const [isRecording, setIsRecording] = useState(false);

  const cameraRef = useRef<ExpoCameraView>(null);
  const isRecordingSV = useSharedValue(false);
  const isRecordingRef = useRef(false);
  const recordingTime = useSharedValue(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const countdownRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const thumbnailRef = useRef<LastMediaThumbnailRef>(null);

  const startTimer = useCallback(() => {
    const startTime = Date.now();
    timerRef.current = setInterval(() => {
      recordingTime.value = Date.now() - startTime;
    }, 100);
  }, [recordingTime]);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = undefined;
    }
    recordingTime.value = 0;
  }, [recordingTime]);

  const cancelCountdown = useCallback(() => {
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = undefined;
    }
    setCountdown(null);
  }, []);

  useEffect(
    () => () => {
      stopTimer();
      cancelCountdown();
    },
    [stopTimer, cancelCountdown],
  );

  const handleCameraReady = useCallback(async () => {
    if (Platform.OS !== 'ios' || !cameraRef.current) return;
    try {
      const lenses = await cameraRef.current.getAvailableLensesAsync();
      setAvailableLenses(lenses);
    } catch {
      setAvailableLenses([]);
    }
  }, []);

  const handleFacingChange = useCallback((nextFacing: CameraType) => {
    setFacing(nextFacing);
    setZoom(0);
    setSelectedLens(undefined);
    setAvailableLenses([]);
    if (nextFacing === 'front') {
      setEnableTorch(false);
    } else {
      setFlash(prev => (prev === 'screen' ? 'off' : prev));
    }
  }, []);

  const handleToggleFacing = useCallback(() => {
    if (isRecordingRef.current) return;
    handleFacingChange(facing === 'back' ? 'front' : 'back');
  }, [facing, handleFacingChange]);

  const handleCycleFlash = useCallback(() => {
    const order = facing === 'front' ? FRONT_FLASH_ORDER : BACK_FLASH_ORDER;
    setFlash(prev => {
      const idx = order.indexOf(prev);
      return order[(idx + 1) % order.length];
    });
  }, [facing]);

  const handleCycleTimer = useCallback(() => {
    setTimerSeconds(prev => {
      const idx = TIMER_ORDER.indexOf(prev);
      return TIMER_ORDER[(idx + 1) % TIMER_ORDER.length];
    });
  }, []);

  const handleSelectZoom = useCallback((nextZoom: number, lensDeviceType?: string) => {
    setZoom(nextZoom);
    setSelectedLens(lensDeviceType);
  }, []);

  const saveToGallery = useCallback(async (filePath: string, type: 'photo' | 'video') => {
    const uri = filePath.startsWith('file://') ? filePath : `file://${filePath}`;

    try {
      const fileName = uri.split('/').pop() || '';
      if (!fileName.includes('.')) {
        return;
      }

      const { granted } = await MediaLibrary.requestPermissionsAsync(true);
      if (!granted) {
        return;
      }

      await MediaLibrary.saveToLibraryAsync(uri);
    } catch (error) {
      console.log(`[MediaLibrary] Failed to save ${type}:`, error);
    }
  }, []);

  const takePhoto = useCallback(async () => {
    if (!cameraRef.current) return;
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.92,
        shutterSound,
      });
      if (!photo?.uri) return;

      const photoUri = photo.uri.startsWith('file://') ? photo.uri : `file://${photo.uri}`;
      thumbnailRef.current?.setMedia(photoUri, 'photo');
      saveToGallery(photoUri, 'photo');
    } catch (e) {
      console.error('Failed to take Photo!', e);
    }
  }, [saveToGallery, shutterSound]);

  const startCountdownAndTakePhoto = useCallback(() => {
    if (timerSeconds === 0) {
      takePhoto();
      return;
    }

    cancelCountdown();
    let remaining: number = timerSeconds;
    setCountdown(remaining);

    countdownRef.current = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        cancelCountdown();
        takePhoto();
      } else {
        setCountdown(remaining);
      }
    }, 1000);
  }, [timerSeconds, takePhoto, cancelCountdown]);

  const startRecording = useCallback(async () => {
    if (!cameraRef.current || isRecordingRef.current) return;
    try {
      if (!muted && !microphonePermission?.granted) {
        await requestMicrophonePermission();
      }

      setShowSettings(false);
      setIsRecording(true);
      isRecordingSV.value = true;
      isRecordingRef.current = true;
      startTimer();

      const video = await cameraRef.current.recordAsync();
      setIsRecording(false);
      isRecordingSV.value = false;
      isRecordingRef.current = false;
      stopTimer();

      if (video?.uri) {
        const videoUri = video.uri.startsWith('file://') ? video.uri : `file://${video.uri}`;
        thumbnailRef.current?.setMedia(videoUri, 'video');
        saveToGallery(videoUri, 'video');
      }
    } catch (e) {
      console.error('Failed to record!', e);
      setIsRecording(false);
      isRecordingSV.value = false;
      isRecordingRef.current = false;
      stopTimer();
    }
  }, [
    muted,
    microphonePermission?.granted,
    requestMicrophonePermission,
    isRecordingSV,
    startTimer,
    stopTimer,
    saveToGallery,
  ]);

  const stopRecording = useCallback(() => {
    if (!cameraRef.current || !isRecordingRef.current) return;
    try {
      cameraRef.current.stopRecording();
    } catch (e) {
      console.error('Failed to stop recording!', e);
      setIsRecording(false);
      isRecordingSV.value = false;
      isRecordingRef.current = false;
      stopTimer();
    }
  }, [isRecordingSV, stopTimer]);

  const handleCapture = useCallback(() => {
    setShowSettings(false);
    if (mode === 'photo') {
      if (countdown !== null) {
        cancelCountdown();
      } else {
        startCountdownAndTakePhoto();
      }
    } else if (isRecordingRef.current) {
      stopRecording();
    } else {
      startRecording();
    }
  }, [mode, countdown, cancelCountdown, startCountdownAndTakePhoto, startRecording, stopRecording]);

  if (!cameraPermission?.granted) {
    return (
      <View style={styles.permissionContainer}>
        <StatusBar barStyle="light-content" />
        <View style={styles.permissionCard}>
          <View style={styles.permissionIconWrap}>
            <CameraIcon size={34} />
          </View>
          <Text style={styles.permissionTitle}>Cần quyền truy cập Camera</Text>
          <Text style={styles.permissionDesc}>
            Cho phép ứng dụng sử dụng Camera và Microphone để chụp ảnh và quay video sắc nét.
          </Text>
          <TouchableOpacity
            style={styles.permissionButton}
            activeOpacity={0.85}
            onPress={async () => {
              await requestCameraPermission();
              await requestMicrophonePermission();
            }}>
            <Text style={styles.permissionButtonText}>Cấp quyền ngay</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.backTextButton} onPress={() => NavigationService.back()}>
            <Text style={styles.backTextButtonLabel}>Quay lại</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Camera Preview with Gestures & Grid */}
      {isScreenFocused && isAppActive && (
        <CameraView
          ref={cameraRef}
          facing={facing}
          mode={mode === 'photo' ? 'picture' : 'video'}
          flash={flash}
          enableTorch={facing === 'back' && enableTorch}
          zoom={zoom}
          selectedLens={selectedLens}
          mirror={facing === 'front' && mirrorFront}
          mute={muted || !microphonePermission?.granted}
          ratio={Platform.OS === 'android' ? ratio : undefined}
          videoQuality={videoQuality}
          videoStabilizationMode={videoStabilization}
          autofocus={Platform.OS === 'ios' ? autofocus : undefined}
          animateShutter
          showGrid={showGrid}
          onDoubleTap={handleToggleFacing}
          onZoomChange={setZoom}
          onCameraReady={handleCameraReady}
          onAvailableLensesChanged={e => setAvailableLenses(e.lenses)}
          onMountError={error => console.error('Camera error:', error.message)}
        />
      )}

      {/* Center Countdown Overlay */}
      {countdown !== null && (
        <View style={styles.countdownOverlay} pointerEvents="box-none">
          <Text style={styles.countdownText}>{countdown}</Text>
          <Pressable style={styles.cancelCountdownBtn} onPress={cancelCountdown}>
            <Text style={styles.cancelCountdownText}>Huỷ</Text>
          </Pressable>
        </View>
      )}

      {/* Controls Overlay */}
      <View style={[styles.overlay, safePadding]} pointerEvents="box-none">
        <LinearGradient
          colors={['rgba(0,0,0,0.55)', 'transparent']}
          style={styles.topGradient}
          pointerEvents="box-none">
          <CameraTopBar
            facing={facing}
            mode={mode}
            flash={flash}
            enableTorch={enableTorch}
            timerSeconds={timerSeconds}
            showGrid={showGrid}
            showSettings={showSettings}
            ratio={ratio}
            videoQuality={videoQuality}
            videoStabilization={videoStabilization}
            autofocus={autofocus}
            muted={muted}
            mirrorFront={mirrorFront}
            shutterSound={shutterSound}
            disabled={isRecording}
            onClose={() => NavigationService.back()}
            onCycleFlash={handleCycleFlash}
            onToggleTorch={() => setEnableTorch(prev => !prev)}
            onCycleTimer={handleCycleTimer}
            onToggleGrid={() => setShowGrid(prev => !prev)}
            onToggleSettings={() => setShowSettings(prev => !prev)}
            onChangeRatio={setRatio}
            onChangeVideoQuality={setVideoQuality}
            onChangeStabilization={setVideoStabilization}
            onChangeAutofocus={setAutofocus}
            onToggleMute={() => setMuted(prev => !prev)}
            onToggleMirrorFront={() => setMirrorFront(prev => !prev)}
            onToggleShutterSound={() => setShutterSound(prev => !prev)}
          />

          <View style={styles.recordingTimerWrap} pointerEvents="none">
            <RecordingTimer elapsedTime={recordingTime} />
          </View>
        </LinearGradient>

        <View style={styles.flex} pointerEvents="none" />

        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.78)']}
          style={styles.bottomControls}
          pointerEvents="box-none">
          {facing === 'back' && (
            <ZoomLensBar
              zoom={zoom}
              selectedLens={selectedLens}
              availableLenses={availableLenses}
              onSelectZoom={handleSelectZoom}
            />
          )}

          <CameraModeSelector
            mode={mode}
            setMode={nextMode => {
              setMode(nextMode);
              setShowSettings(false);
            }}
            disabled={isRecording || countdown !== null}
          />

          <View style={styles.captureRow} pointerEvents="box-none">
            <View style={styles.sideSlot}>
              <LastMediaThumbnail ref={thumbnailRef} />
            </View>

            <CaptureButton mode={mode} isRecording={isRecordingSV} onPress={handleCapture} />

            <View style={styles.sideSlot}>
              {!isRecording && (
                <CameraSelectorButton facing={facing} setFacing={handleFacingChange} />
              )}
            </View>
          </View>
        </LinearGradient>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  flex: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'space-between',
  },
  topGradient: {
    paddingBottom: vs(12),
  },
  recordingTimerWrap: {
    alignItems: 'center',
    marginTop: vs(8),
  },
  bottomControls: {
    paddingTop: vs(16),
    paddingBottom: vs(22),
  },
  captureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: s(20),
  },
  sideSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
  },
  countdownText: {
    color: '#FFFFFF',
    fontSize: fs(88),
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 12,
  },
  cancelCountdownBtn: {
    marginTop: vs(14),
    paddingHorizontal: s(18),
    paddingVertical: vs(7),
    borderRadius: s(18),
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  cancelCountdownText: {
    color: '#FFFFFF',
    fontSize: fs(13),
    fontWeight: '600',
  },
  permissionContainer: {
    flex: 1,
    backgroundColor: '#09090B',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: s(24),
  },
  permissionCard: {
    width: '100%',
    backgroundColor: 'rgba(24, 24, 27, 0.95)',
    borderRadius: s(24),
    padding: s(24),
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  permissionIconWrap: {
    width: s(68),
    height: s(68),
    borderRadius: s(34),
    backgroundColor: 'rgba(255, 214, 10, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: vs(16),
  },
  permissionTitle: {
    color: '#FFFFFF',
    fontSize: fs(18),
    fontWeight: '700',
    marginBottom: vs(8),
    textAlign: 'center',
  },
  permissionDesc: {
    color: 'rgba(255, 255, 255, 0.68)',
    fontSize: fs(13.5),
    lineHeight: fs(20),
    textAlign: 'center',
    marginBottom: vs(22),
  },
  permissionButton: {
    width: '100%',
    backgroundColor: '#FFD60A',
    paddingVertical: vs(13),
    borderRadius: s(14),
    alignItems: 'center',
  },
  permissionButtonText: {
    color: '#09090B',
    fontSize: fs(15),
    fontWeight: '700',
  },
  backTextButton: {
    marginTop: vs(14),
    paddingVertical: vs(6),
  },
  backTextButtonLabel: {
    color: 'rgba(255, 255, 255, 0.65)',
    fontSize: fs(13.5),
    fontWeight: '500',
  },
});
