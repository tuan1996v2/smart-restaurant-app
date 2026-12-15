import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import type { StaticScreenProps } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { toast } from '@/components/ui/alert/useAlertStore';
import AppText from '@/components/ui/appText/AppText';
import AppVideoPlayer, { type AppVideoPlayerRef } from '@/components/ui/appVideo/AppVideoPlayer';
import { BlurContainer } from '@/components/ui/blurContainer/BlurContainer';
import NavigationService from '@/navigation/NavigationService';
import { s, vs } from '@/theme/Responsive';
import { useStyles } from '@/theme/useStyles';
import { CloseIcon } from '../icons/CloseIcon';
import { createVideoScreenStyles } from './VideoScreen.styles';

type Props = StaticScreenProps<{
  videoURL: string;
}>;

const PLAYBACK_RATES = [1, 1.25, 1.5, 2, 0.5] as const;

export function VideoScreen({
  route: {
    params: { videoURL },
  },
}: Props) {
  const { t } = useTranslation();
  const styles = useStyles(createVideoScreenStyles);
  const insets = useSafeAreaInsets();
  const videoRef = useRef<AppVideoPlayerRef>(null);

  const [muted, setMuted] = useState(false);
  const [rateIndex, setRateIndex] = useState(0);

  const playbackRate = PLAYBACK_RATES[rateIndex] ?? 1;

  const containerInsets = useMemo(
    () => ({
      paddingBottom: insets.bottom,
    }),
    [insets.bottom],
  );

  const topBarInsets = useMemo(
    () => ({
      paddingTop: insets.top + vs(10),
      paddingLeft: Math.max(insets.left, s(16)),
      paddingRight: Math.max(insets.right, s(16)),
    }),
    [insets.top, insets.left, insets.right],
  );

  const handleToggleMute = useCallback(() => {
    setMuted(prev => !prev);
  }, []);

  const handleCycleSpeed = useCallback(() => {
    setRateIndex(prev => (prev + 1) % PLAYBACK_RATES.length);
  }, []);

  const handleEnterPiP = useCallback(() => {
    try {
      videoRef.current?.enterPictureInPicture();
    } catch {
      toast.warning(t('video.pip_unsupported'));
    }
  }, [t]);

  const handleClose = useCallback(() => {
    NavigationService.back();
  }, []);

  return (
    <View style={[styles.container, containerInsets]}>
      <AppVideoPlayer
        ref={videoRef}
        source={videoURL}
        autoPlay
        loop
        muted={muted}
        rate={playbackRate}
        controls
        keepScreenAwake
        pictureInPicture
        fullscreenAutorotate
        ignoreSilentSwitchMode="ignore"
        pauseOnBlur
        pauseOnBackground
        style={styles.video}
      />

      {/* Top quick actions + Close */}
      <View style={[styles.topBar, topBarInsets]} pointerEvents="box-none">
        <View style={styles.actionsGroup}>
          <Pressable
            onPress={handleCycleSpeed}
            style={styles.actionPill}
            accessibilityRole="button">
            <BlurContainer tint="dark" intensity={55} style={styles.actionPillInner}>
              <AppText variant="caption" style={styles.actionPillText}>
                {playbackRate}x
              </AppText>
            </BlurContainer>
          </Pressable>

          <Pressable
            onPress={handleToggleMute}
            style={styles.actionPill}
            accessibilityRole="button">
            <BlurContainer tint="dark" intensity={55} style={styles.actionPillInner}>
              <AppText variant="caption" style={styles.actionPillText}>
                {muted ? t('video.unmute') : t('video.mute')}
              </AppText>
            </BlurContainer>
          </Pressable>

          <Pressable onPress={handleEnterPiP} style={styles.actionPill} accessibilityRole="button">
            <BlurContainer tint="dark" intensity={55} style={styles.actionPillInner}>
              <AppText variant="caption" style={styles.actionPillText}>
                PiP
              </AppText>
            </BlurContainer>
          </Pressable>
        </View>

        <Pressable
          style={styles.closeButton}
          onPress={handleClose}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}>
          <CloseIcon size={20} />
        </Pressable>
      </View>
    </View>
  );
}
