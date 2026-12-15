import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Linking,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path } from 'react-native-svg';
import { BlurContainer } from '@/components/ui/blurContainer/BlurContainer';
import { BUILD_VERSION } from '@/env';
import { refreshRemoteConfig } from '@/firebase/remoteConfigService';
import { useFeatureFlagStore } from '@/store/useFeatureFlagStore';
import { useStyles } from '@/theme/useStyles';
import { useThemeStore } from '@/store/useThemeStore';
import { s } from '@/theme/Responsive';
import logger from '@/utils/logger';
import { createAppGateOverlayStyles } from './AppGateOverlay.styles';

const noop = () => {};

const MaintenanceGlyph: React.FC = () => (
  <Svg width={s(28)} height={s(28)} viewBox="0 0 24 24" fill="none">
    <Path
      d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z"
      stroke="#FFFFFF"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const UpdateGlyph: React.FC = () => (
  <Svg width={s(28)} height={s(28)} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="9.5" stroke="rgba(255,255,255,0.4)" strokeWidth={1.6} />
    <Path
      d="M12 16V8M12 8L8.5 11.5M12 8L15.5 11.5"
      stroke="#FFFFFF"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const GRADIENT_START = { x: 0, y: 0 } as const;
const GRADIENT_END_DIAG = { x: 1, y: 1 } as const;
const GRADIENT_END_H = { x: 1, y: 0 } as const;
const ICON_GRADIENT_MAINTENANCE = ['#6366F1', '#3B82F6'] as const;
const ICON_GRADIENT_UPDATE = ['#F59E0B', '#EF4444'] as const;
const CTA_GRADIENT_MAINTENANCE = ['#4F46E5', '#2563EB'] as const;
const CTA_GRADIENT_UPDATE = ['#F59E0B', '#EA580C'] as const;
const SHEEN_DARK = ['rgba(255, 255, 255, 0.10)', 'rgba(255, 255, 255, 0.01)'] as const;
const SHEEN_LIGHT = ['rgba(255, 255, 255, 0.65)', 'rgba(255, 255, 255, 0.12)'] as const;

/**
 * Global Blocking Force-Update & Maintenance Gate Modal (iOS Liquid Glass UI).
 * - Tương thích mượt trên mọi kích thước Phone & Tablet (maxWidth: 420, căn giữa an toàn).
 * - Chặn hoàn toàn mọi thao tác bên dưới và nút Back vật lý trên Android.
 */
const AppGateOverlayContent: React.FC = () => {
  const forceUpdateTitle = useFeatureFlagStore(state => state.forceUpdateTitle);
  const forceUpdateMessage = useFeatureFlagStore(state => state.forceUpdateMessage);
  const requiredVersion = useFeatureFlagStore(state => state.requiredVersion);
  const storeUrl = useFeatureFlagStore(state => state.storeUrl);
  const isMaintenanceMode = useFeatureFlagStore(state => state.isMaintenanceMode);
  const maintenanceTitle = useFeatureFlagStore(state => state.maintenanceTitle);
  const maintenanceMessage = useFeatureFlagStore(state => state.maintenanceMessage);

  const [isChecking, setIsChecking] = useState(false);

  const styles = useStyles(createAppGateOverlayStyles);
  const mode = useThemeStore(state => state.mode);
  const isDark = mode === 'dark';

  useEffect(() => {
    const backSub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => {
      backSub.remove();
    };
  }, []);

  const handleOpenStore = useCallback(() => {
    if (!storeUrl) return;
    Linking.openURL(storeUrl).catch(err => {
      logger.error('[AppGateOverlay] Failed to open store URL', err, { storeUrl });
    });
  }, [storeUrl]);

  const handleRefreshGate = useCallback(async () => {
    if (isChecking) return;
    setIsChecking(true);
    try {
      await refreshRemoteConfig();
    } finally {
      setIsChecking(false);
    }
  }, [isChecking]);

  const iconGradient = isMaintenanceMode ? ICON_GRADIENT_MAINTENANCE : ICON_GRADIENT_UPDATE;
  const ctaGradient = isMaintenanceMode ? CTA_GRADIENT_MAINTENANCE : CTA_GRADIENT_UPDATE;
  const sheenGradient = isDark ? SHEEN_DARK : SHEEN_LIGHT;

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={noop}>
      <View style={styles.backdrop} accessibilityViewIsModal>
        <BlurContainer
          intensity={isDark ? 45 : 35}
          tint={isDark ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
        />

        <View style={styles.ambientOrbTop} pointerEvents="none" />
        <View style={styles.ambientOrbBottom} pointerEvents="none" />

        <View style={styles.cardShadow}>
          <View style={styles.cardClip}>
            <BlurContainer
              intensity={isDark ? 75 : 85}
              tint={isDark ? 'dark' : 'light'}
              style={styles.glassSurface}>
              <LinearGradient
                colors={sheenGradient}
                start={GRADIENT_START}
                end={GRADIENT_END_DIAG}
                style={styles.specularSheen}>
                {/* Status Pill */}
                <View
                  style={[
                    styles.statusBadge,
                    isMaintenanceMode ? styles.statusBadgeMaintenance : styles.statusBadgeUpdate,
                  ]}>
                  <Text
                    style={[
                      styles.statusBadgeText,
                      isMaintenanceMode ? styles.statusTextMaintenance : styles.statusTextUpdate,
                    ]}>
                    {isMaintenanceMode ? 'BẢO TRÌ HỆ THỐNG' : 'CẬP NHẬT BẮT BUỘC'}
                  </Text>
                </View>

                {/* Glass Icon Emblem */}
                <View style={styles.iconOuterRing}>
                  <LinearGradient
                    colors={iconGradient}
                    start={GRADIENT_START}
                    end={GRADIENT_END_DIAG}
                    style={styles.iconInnerCircle}>
                    {isMaintenanceMode ? <MaintenanceGlyph /> : <UpdateGlyph />}
                  </LinearGradient>
                </View>

                {/* Title & Message */}
                <Text style={styles.title}>
                  {isMaintenanceMode ? maintenanceTitle : forceUpdateTitle}
                </Text>
                <Text style={styles.description}>
                  {isMaintenanceMode ? maintenanceMessage : forceUpdateMessage}
                </Text>

                {/* Version Comparison Pill (Force Update) */}
                {!isMaintenanceMode && requiredVersion ? (
                  <View style={styles.versionCompareRow}>
                    <Text style={styles.versionOld}>{`v${BUILD_VERSION || '1.0.0'}`}</Text>
                    <Text style={styles.versionArrow}>-&gt;</Text>
                    <Text style={styles.versionNew}>{`v${requiredVersion}`}</Text>
                  </View>
                ) : null}

                {/* Primary Pill CTA */}
                {isMaintenanceMode ? (
                  <Pressable
                    onPress={handleRefreshGate}
                    disabled={isChecking}
                    style={({ pressed }) => [styles.ctaPressable, pressed && styles.ctaPressed]}>
                    <LinearGradient
                      colors={ctaGradient}
                      start={GRADIENT_START}
                      end={GRADIENT_END_H}
                      style={styles.ctaGradient}>
                      {isChecking ? <ActivityIndicator size="small" color="#FFFFFF" /> : null}
                      <Text style={styles.ctaText}>
                        {isChecking ? 'Đang kiểm tra...' : 'Kiểm tra lại'}
                      </Text>
                    </LinearGradient>
                  </Pressable>
                ) : (
                  <>
                    {storeUrl ? (
                      <Pressable
                        onPress={handleOpenStore}
                        style={({ pressed }) => [
                          styles.ctaPressable,
                          pressed && styles.ctaPressed,
                        ]}>
                        <LinearGradient
                          colors={ctaGradient}
                          start={GRADIENT_START}
                          end={GRADIENT_END_H}
                          style={styles.ctaGradient}>
                          <Text style={styles.ctaText}>Cập nhật ngay</Text>
                        </LinearGradient>
                      </Pressable>
                    ) : null}

                    <Pressable
                      onPress={handleRefreshGate}
                      disabled={isChecking}
                      style={styles.secondaryAction}>
                      <Text style={styles.secondaryActionText}>
                        {isChecking ? 'Đang kiểm tra trạng thái...' : 'Kiểm tra lại phiên bản'}
                      </Text>
                    </Pressable>
                  </>
                )}
              </LinearGradient>
            </BlurContainer>
          </View>
        </View>
      </View>
    </Modal>
  );
};

// Shell nhẹ: 0 subscription nặng khi gate không hiển thị
const AppGateOverlay: React.FC = () => {
  const isVisible = useFeatureFlagStore(
    state => state.isMaintenanceMode || state.isForceUpdateRequired,
  );
  if (!isVisible) return null;
  return <AppGateOverlayContent />;
};

export default React.memo(AppGateOverlay);
