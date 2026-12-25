import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import type { StaticScreenProps } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { useSharedValue } from 'react-native-reanimated';
import { WebView, type WebViewNavigation } from 'react-native-webview';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppIcon from '@/components/ui/appIcon/AppIcon';
import AppPress from '@/components/ui/appPress/AppPress';
import AppProgressBar from '@/components/ui/appProgress/AppProgressBar';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import { PRIVACY_POLICY_URL } from '@/env';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { ms, vs } from '@/theme/Responsive';
import { useStyles } from '@/theme/useStyles';
import { hapticFeedback } from '@/utils/haptics';
import { createWebViewScreenStyles } from './WebViewScreen.styles';

type Props = StaticScreenProps<{
  url?: string;
  title?: string;
}>;

const WebViewScreen = memo(({ route }: Props) => {
  const { url = PRIVACY_POLICY_URL, title } = route.params ?? {};
  const { t } = useTranslation();
  const styles = useStyles(createWebViewScreenStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode] || ThemeTokens.light;

  const webViewRef = useRef<WebView<Record<string, unknown>>>(null);
  const loadProgress = useSharedValue(0);

  const [hasError, setHasError] = useState(false);
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);
  const [currentUrl, setCurrentUrl] = useState(url);

  const handleLoadProgress = useCallback(
    ({ nativeEvent }: { nativeEvent: { progress: number } }) => {
      // Direct SharedValue update -> 0 React re-renders while loading WebView
      loadProgress.value = nativeEvent.progress;
    },
    [loadProgress],
  );

  const handleNavigationStateChange = useCallback((navState: WebViewNavigation) => {
    setCanGoBack(navState.canGoBack);
    setCanGoForward(navState.canGoForward);
    if (navState.url) {
      setCurrentUrl(navState.url);
    }
  }, []);

  const handleReload = useCallback(() => {
    hapticFeedback.light();
    setHasError(false);
    loadProgress.value = 0;
    webViewRef.current?.reload();
  }, [loadProgress]);

  const handleGoBack = useCallback(() => {
    if (!canGoBack) return;
    hapticFeedback.light();
    webViewRef.current?.goBack();
  }, [canGoBack]);

  const handleGoForward = useCallback(() => {
    if (!canGoForward) return;
    hapticFeedback.light();
    webViewRef.current?.goForward();
  }, [canGoForward]);

  const handleOpenExternal = useCallback(() => {
    const target = currentUrl || url;
    if (!/^https?:\/\//i.test(target)) return;
    hapticFeedback.light();
    Linking.openURL(target).catch(() => {});
  }, [currentUrl, url]);

  const source = useMemo(() => ({ uri: url }), [url]);

  const rightSlot = useMemo(
    () => (
      <AppPress onPress={handleReload} style={styles.headerChip} haptic>
        <Text style={styles.headerChipText}>{t('webview.reload')}</Text>
      </AppPress>
    ),
    [styles.headerChip, styles.headerChipText, handleReload, t],
  );

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader
          title={title || t('webview.default_title')}
          subtitle={currentUrl}
          rightComponent={rightSlot}
        />

        <View style={styles.progressWrap}>
          <AppProgressBar progress={loadProgress} height={vs(4)} label={t('webview.loading')} />
        </View>

        <View style={styles.webViewWrapper}>
          {hasError ? (
            <EmptyState
              title={t('webview.error_title')}
              description={t('webview.error_desc')}
              actionLabel={t('video.retry')}
              onAction={handleReload}
            />
          ) : (
            <WebView<Record<string, unknown>>
              ref={webViewRef}
              source={source}
              style={styles.webView}
              onLoadProgress={handleLoadProgress}
              onNavigationStateChange={handleNavigationStateChange}
              onError={() => setHasError(true)}
              onHttpError={({ nativeEvent }) => {
                if (nativeEvent.statusCode >= 400 && nativeEvent.url === currentUrl) {
                  setHasError(true);
                }
              }}
              onContentProcessDidTerminate={() => webViewRef.current?.reload()}
              onRenderProcessGone={() => setHasError(true)}
              javaScriptEnabled
              domStorageEnabled
            />
          )}
        </View>

        <View style={styles.toolbar}>
          <View style={styles.navGroup}>
            <AppPress
              disableAnimation
              disabled={!canGoBack}
              onPress={handleGoBack}
              style={[styles.navBtn, !canGoBack && styles.navBtnDisabled]}>
              <AppIcon name="chevron-left" size={ms(17)} color={theme.text} />
            </AppPress>
            <AppPress
              disableAnimation
              disabled={!canGoForward}
              onPress={handleGoForward}
              style={[styles.navBtn, !canGoForward && styles.navBtnDisabled]}>
              <AppIcon name="chevron-right" size={ms(17)} color={theme.text} />
            </AppPress>
          </View>

          <AppPress onPress={handleOpenExternal} style={styles.externalBtn} haptic>
            <Text style={styles.externalBtnText}>{t('webview.open_external')}</Text>
          </AppPress>
        </View>
      </View>
    </AppScreen>
  );
});

WebViewScreen.displayName = 'WebViewScreen';

export default WebViewScreen;
