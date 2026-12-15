import React, {
  forwardRef,
  memo,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  AppState,
  Platform,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { NavigationContext } from '@react-navigation/native';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useTranslation } from 'react-i18next';
import {
  VideoView,
  useEvent,
  useVideoPlayer,
  type FullscreenOrientation,
  type IgnoreSilentSwitchMode,
  type MixAudioMode,
  type OnLoadData,
  type OnPlaybackStateChangeData,
  type OnProgressData,
  type ResizeMode,
  type VideoConfig,
  type VideoPlayer,
  type VideoRuntimeError,
  type VideoSource,
  type VideoViewProps,
  type VideoViewRef,
} from 'react-native-video';
import * as AppIcons from '@/assets/icon';
import AppPress from '@/components/ui/appPress/AppPress';
import AppText from '@/components/ui/appText/AppText';
import { s } from '@/theme/Responsive';
import { useStyles } from '@/theme/useStyles';
import { createAppVideoPlayerStyles } from './AppVideoPlayer.styles';

export interface AppVideoPlayerRef {
  play: () => void;
  pause: () => void;
  seekTo: (seconds: number) => void;
  seekBy: (seconds: number) => void;
  retry: () => void;
  enterFullscreen: () => void;
  exitFullscreen: () => void;
  enterPictureInPicture: () => void;
  exitPictureInPicture: () => void;
  player: VideoPlayer;
}

export interface AppVideoPlayerProps {
  source: VideoSource | VideoConfig;
  autoPlay?: boolean;
  paused?: boolean;
  loop?: boolean;
  muted?: boolean;
  volume?: number;
  rate?: number;
  ignoreSilentSwitchMode?: IgnoreSilentSwitchMode;
  mixAudioMode?: MixAudioMode;
  playInBackground?: boolean;
  progressUpdateInterval?: number;
  pauseOnBlur?: boolean;
  pauseOnBackground?: boolean;
  controls?: boolean;
  resizeMode?: ResizeMode;
  poster?: VideoViewProps['poster'];
  keepScreenAwake?: boolean;
  surfaceType?: VideoViewProps['surfaceType'];
  pictureInPicture?: boolean;
  autoEnterPictureInPicture?: boolean;
  fullscreenOrientation?: FullscreenOrientation;
  fullscreenAutorotate?: boolean;
  showLoadingIndicator?: boolean;
  showErrorOverlay?: boolean;
  errorMessage?: string;
  style?: StyleProp<ViewStyle>;
  videoStyle?: ViewStyle;
  onPlayerReady?: (player: VideoPlayer) => void;
  onLoad?: (data: OnLoadData) => void;
  onProgress?: (data: OnProgressData) => void;
  onBuffer?: (isBuffering: boolean) => void;
  onEnd?: () => void;
  onError?: (error: VideoRuntimeError) => void;
  onPlaybackStateChange?: (data: OnPlaybackStateChangeData) => void;
  onFullscreenChange?: (fullscreen: boolean) => void;
  onPictureInPictureChange?: (isInPictureInPicture: boolean) => void;
}

/**
 * Reusable production Video Player backed by `react-native-video` v7 (Nitro Modules).
 * Features: forwardRef imperative controls, loading/error + Retry UI, auto-pause on screen blur/background,
 * iOS silent switch handling, speed (`rate`), volume, Fullscreen & Picture-in-Picture support.
 */
const AppVideoPlayer = memo(
  forwardRef<AppVideoPlayerRef, AppVideoPlayerProps>(
    (
      {
        source,
        autoPlay = false,
        paused,
        loop = true,
        muted = false,
        volume = 1,
        rate = 1,
        ignoreSilentSwitchMode = 'ignore',
        mixAudioMode = 'auto',
        playInBackground = false,
        progressUpdateInterval = 500,
        pauseOnBlur = true,
        pauseOnBackground = true,
        controls = true,
        resizeMode = 'contain',
        poster,
        keepScreenAwake = false,
        surfaceType = 'surface',
        pictureInPicture = true,
        autoEnterPictureInPicture = false,
        fullscreenOrientation = 'all',
        fullscreenAutorotate = true,
        showLoadingIndicator = true,
        showErrorOverlay = true,
        errorMessage,
        style,
        videoStyle,
        onPlayerReady,
        onLoad,
        onProgress,
        onBuffer,
        onEnd,
        onError,
        onPlaybackStateChange,
        onFullscreenChange,
        onPictureInPictureChange,
      },
      ref,
    ) => {
      const styles = useStyles(createAppVideoPlayerStyles);
      const { t } = useTranslation();
      const navigation = useContext(NavigationContext);
      const videoViewRef = useRef<VideoViewRef>(null);

      const onPlayerReadyRef = useRef(onPlayerReady);
      onPlayerReadyRef.current = onPlayerReady;
      const onErrorRef = useRef(onError);
      onErrorRef.current = onError;

      const [isBuffering, setIsBuffering] = useState(Boolean(autoPlay || paused === false));
      const [errorText, setErrorText] = useState<string | null>(null);

      const player = useVideoPlayer(source, createdPlayer => {
        createdPlayer.loop = loop;
        createdPlayer.muted = muted;
        createdPlayer.volume = volume;
        createdPlayer.rate = rate;
        createdPlayer.mixAudioMode = mixAudioMode;
        createdPlayer.playInBackground = playInBackground;
        createdPlayer.progressUpdateInterval = progressUpdateInterval;
        if (Platform.OS === 'ios') {
          createdPlayer.ignoreSilentSwitchMode = ignoreSilentSwitchMode;
        }
        if (autoPlay && paused !== true) {
          createdPlayer.play();
        }
        onPlayerReadyRef.current?.(createdPlayer);
      });

      // Sync reactive config properties
      useEffect(() => {
        try {
          player.loop = loop;
          player.muted = muted;
          player.volume = volume;
          player.rate = rate;
          player.mixAudioMode = mixAudioMode;
          player.playInBackground = playInBackground;
          player.progressUpdateInterval = progressUpdateInterval;
          if (Platform.OS === 'ios') {
            player.ignoreSilentSwitchMode = ignoreSilentSwitchMode;
          }
        } catch {
          // Ignore updates if native player is already released
        }
      }, [
        player,
        loop,
        muted,
        volume,
        rate,
        mixAudioMode,
        playInBackground,
        progressUpdateInterval,
        ignoreSilentSwitchMode,
      ]);

      // Controlled play/pause when `paused` prop is explicitly provided
      useEffect(() => {
        if (paused === undefined) {
          return;
        }
        try {
          if (paused) {
            player.pause();
          } else {
            player.play();
          }
        } catch {
          // Ignore updates if native player is already released
        }
      }, [player, paused]);

      // Auto-pause when app goes to background
      useEffect(() => {
        if (!pauseOnBackground || playInBackground) {
          return;
        }
        const subscription = AppState.addEventListener('change', nextState => {
          if (nextState === 'background' || nextState === 'inactive') {
            try {
              player.pause();
            } catch {
              // Ignore
            }
          }
        });
        return () => {
          subscription.remove();
        };
      }, [player, pauseOnBackground, playInBackground]);

      // Auto-pause when leaving current Navigation screen
      useEffect(() => {
        if (!pauseOnBlur || !navigation) {
          return;
        }
        const unsubscribe = navigation.addListener('blur', () => {
          try {
            player.pause();
          } catch {
            // Ignore
          }
        });
        return unsubscribe;
      }, [navigation, pauseOnBlur, player]);

      // Keep screen awake during playback when keepScreenAwake is enabled
      useEffect(() => {
        if (!keepScreenAwake) {
          return;
        }
        void activateKeepAwakeAsync('AppVideoPlayer').catch(() => {});
        return () => {
          void deactivateKeepAwake('AppVideoPlayer').catch(() => {});
        };
      }, [keepScreenAwake]);

      // Native event listeners via RN Video v7 useEvent (zero per-second React state updates)
      useEvent(player, 'onLoadStart', () => {
        setErrorText(null);
        setIsBuffering(true);
      });

      useEvent(player, 'onStatusChange', status => {
        if (status === 'loading') {
          setIsBuffering(true);
        } else {
          setIsBuffering(false);
        }
      });

      useEvent(player, 'onLoad', data => {
        setIsBuffering(false);
        setErrorText(null);
        onLoad?.(data);
      });

      useEvent(player, 'onReadyToDisplay', () => {
        setIsBuffering(false);
      });

      useEvent(player, 'onBuffer', buffering => {
        setIsBuffering(buffering);
        onBuffer?.(buffering);
      });

      useEvent(player, 'onProgress', data => {
        onProgress?.(data);
      });

      useEvent(player, 'onEnd', () => {
        onEnd?.();
      });

      useEvent(player, 'onPlaybackStateChange', data => {
        onPlaybackStateChange?.(data);
      });

      useEvent(player, 'onError', error => {
        setIsBuffering(false);
        setErrorText(error?.message || t('video.load_error'));
        onErrorRef.current?.(error);
      });

      const handleRetry = useCallback(() => {
        setErrorText(null);
        setIsBuffering(true);
        void player
          .replaceSourceAsync(source)
          .then(() => {
            if (autoPlay || paused === false) {
              player.play();
            }
          })
          .catch(() => {
            setIsBuffering(false);
            setErrorText(t('video.load_error'));
          });
      }, [player, source, autoPlay, paused, t]);

      useImperativeHandle(
        ref,
        () => ({
          play: () => player.play(),
          pause: () => player.pause(),
          seekTo: seconds => player.seekTo(seconds),
          seekBy: seconds => player.seekBy(seconds),
          retry: handleRetry,
          enterFullscreen: () => videoViewRef.current?.enterFullscreen(),
          exitFullscreen: () => videoViewRef.current?.exitFullscreen(),
          enterPictureInPicture: () => videoViewRef.current?.enterPictureInPicture(),
          exitPictureInPicture: () => videoViewRef.current?.exitPictureInPicture(),
          player,
        }),
        [player, handleRetry],
      );

      return (
        <View style={[styles.container, style]}>
          <VideoView
            ref={videoViewRef}
            style={videoStyle ?? styles.video}
            player={player}
            controls={controls}
            resizeMode={resizeMode}
            poster={poster}
            keepScreenAwake={keepScreenAwake}
            surfaceType={surfaceType}
            pictureInPicture={pictureInPicture}
            autoEnterPictureInPicture={autoEnterPictureInPicture}
            fullscreenOrientation={fullscreenOrientation}
            fullscreenAutorotate={fullscreenAutorotate}
            onFullscreenChange={onFullscreenChange}
            onPictureInPictureChange={onPictureInPictureChange}
          />

          {showLoadingIndicator && isBuffering && !errorText ? (
            <View style={styles.loadingOverlay} pointerEvents="none">
              <View style={styles.loadingBadge}>
                <ActivityIndicator size="small" color="#FFFFFF" />
              </View>
            </View>
          ) : null}

          {showErrorOverlay && errorText ? (
            <View style={styles.errorOverlay}>
              <AppIcons.IconAlert width={s(28)} height={s(28)} fill="#F87171" />
              <AppText variant="subtitle" style={styles.errorTitle}>
                {t('video.load_failed_title')}
              </AppText>
              <AppText variant="caption" style={styles.errorMessage} numberOfLines={2}>
                {errorMessage || errorText}
              </AppText>
              <AppPress onPress={handleRetry} style={styles.retryButton}>
                <AppText variant="caption" style={styles.retryButtonText}>
                  {t('video.retry')}
                </AppText>
              </AppPress>
            </View>
          ) : null}
        </View>
      );
    },
  ),
);

AppVideoPlayer.displayName = 'AppVideoPlayer';

export default AppVideoPlayer;
