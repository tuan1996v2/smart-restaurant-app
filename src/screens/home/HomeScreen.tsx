import React, { memo, useCallback, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import * as ExpoClipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppText from '@/components/ui/appText/AppText';
import AppTag from '@/components/ui/appTag/AppTag';
import GuestTablePane from './components/GuestTablePane';
import GuestKioskFeedPane from './components/GuestKioskFeedPane';
import StaffDashboardPane from './components/StaffDashboardPane';
import { BUILD_VERSION } from '@/env';
import { useAuthStore } from '@/store/useAuthStore';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useStyles } from '@/theme/useStyles';
import { useResponsive, vs } from '@/theme/Responsive';
import NavigationService from '@/navigation/NavigationService';
import { toast } from '@/components/ui/alert/useAlertStore';
import type { MenuItemResponse, OrderResponse } from '@/api/types';
import { authApi } from '@/features/auth';
import { guestApi, useGuestOrderStore } from '@/features/guest';
import { isSameDishesList, isSameOrderSnapshot } from '@/features/guest/utils/snapshotEquality';
import createStyles from './HomeScreen.styles';
import useRenderLog from '@/hooks/useRenderLog';

const HomeScreen: React.FC = () => {
  const { t } = useTranslation();
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { isTablet, isTabletLandscape } = useResponsive();
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode] || ThemeTokens.light;

  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const user = useAuthStore(state => state.user);
  const updateUser = useAuthStore(state => state.updateUser);
  const clearSession = useAuthStore(state => state.clearSession);

  const boundTable = useGuestOrderStore(state => state.boundTable);
  const activeOrderId = useGuestOrderStore(state => state.activeOrderId);
  const syncBoundTable = useGuestOrderStore(state => state.syncBoundTable);

  const [featuredDishes, setFeaturedDishes] = useState<MenuItemResponse[]>([]);
  const [liveOrder, setLiveOrder] = useState<OrderResponse | null>(null);

  const headerTopStyle = useMemo(() => ({ paddingTop: insets.top + vs(4) }), [insets.top]);
  const isGuestKioskMode = Boolean(boundTable) && !isAuthenticated;
  const isBoundTableLocked = boundTable?.status === 'LOCKED';

  useRenderLog('HomeScreen');

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const syncHomeData = async () => {
        const tasks: Array<Promise<void>> = [];

        if (isAuthenticated && !user?.staffCode) {
          tasks.push(
            authApi
              .getMyProfile()
              .then(profile => {
                if (!active) return;
                updateUser({
                  userId: profile.id,
                  fullName: profile.fullName,
                  phone: profile.phone,
                  staffCode: profile.staffCode,
                  role: profile.role,
                });
              })
              .catch(() => {}),
          );
        }

        if (boundTable?.id) {
          tasks.push(
            guestApi
              .getTableById(boundTable.id)
              .then(freshTable => {
                if (active) syncBoundTable(freshTable);
              })
              .catch(() => {}),
          );

          if (!isAuthenticated) {
            if (activeOrderId) {
              tasks.push(
                guestApi
                  .getOrderDetail(activeOrderId)
                  .then(detail => {
                    if (!active) return;
                    setLiveOrder(prev => (isSameOrderSnapshot(prev, detail) ? prev : detail));
                  })
                  .catch(() => {
                    if (active) setLiveOrder(prev => (prev === null ? prev : null));
                  }),
              );
            } else {
              setLiveOrder(prev => (prev === null ? prev : null));
              tasks.push(
                guestApi
                  .searchMenuItems({ page: 0, size: isTablet ? 6 : 4 })
                  .then(res => {
                    if (!active) return;
                    setFeaturedDishes(prev =>
                      isSameDishesList(prev, res.content) ? prev : res.content,
                    );
                  })
                  .catch(() => {}),
              );
            }
          }
        }

        await Promise.all(tasks);
      };

      syncHomeData();

      return () => {
        active = false;
      };
    }, [
      activeOrderId,
      boundTable?.id,
      isAuthenticated,
      isTablet,
      syncBoundTable,
      updateUser,
      user?.staffCode,
    ]),
  );

  const handleCopyStaffCode = useCallback(async () => {
    if (!user?.staffCode) return;
    await ExpoClipboard.setStringAsync(user.staffCode);
    toast.success(t('auth.staff_code_copied', { code: user.staffCode }));
  }, [t, user?.staffCode]);

  const handleLogout = useCallback(() => {
    clearSession();
    toast.success(t('auth.logout_success'));
  }, [clearSession, t]);

  const homeInnerContent = (
    <>
      <View style={styles.headerRow}>
        <View style={styles.headerTitleWrap}>
          <AppText variant="h1">{t('restaurant.app_title')}</AppText>
          <AppText variant={isTablet ? 'body' : 'bodySm'} color="secondary">
            {t('restaurant.app_subtitle')}
          </AppText>
        </View>
        <View style={styles.headerActions}>
          {isGuestKioskMode ? (
            <AppTag
              label={t('restaurant.staff_login_short')}
              tone="primary"
              variant="outline"
              size={isTablet ? 'lg' : 'sm'}
              onPress={() => NavigationService.navigate('LoginScreen')}
            />
          ) : null}
          <AppTag
            label={t('settings.title')}
            tone="neutral"
            variant="soft"
            size={isTablet ? 'lg' : 'sm'}
            onPress={() => NavigationService.navigate('SettingsScreen')}
          />
        </View>
      </View>

      <View style={isTabletLandscape ? styles.tabletDualRow : styles.sectionBody}>
        <GuestTablePane
          boundTable={boundTable}
          activeOrderId={activeOrderId}
          isGuestKioskMode={isGuestKioskMode}
          isTablet={isTablet}
          isTabletLandscape={isTabletLandscape}
          styles={styles}
        />

        {isGuestKioskMode ? (
          <GuestKioskFeedPane
            activeOrderId={activeOrderId}
            liveOrder={liveOrder}
            featuredDishes={featuredDishes}
            isBoundTableLocked={isBoundTableLocked}
            isTablet={isTablet}
            isTabletLandscape={isTabletLandscape}
            styles={styles}
          />
        ) : (
          <StaffDashboardPane
            isAuthenticated={isAuthenticated}
            user={user}
            isTablet={isTablet}
            isTabletLandscape={isTabletLandscape}
            onCopyStaffCode={handleCopyStaffCode}
            onLogout={handleLogout}
            styles={styles}
          />
        )}
      </View>

      {!isGuestKioskMode ? (
        <View style={styles.footerVersion}>
          <AppText variant="caption" color="muted">
            {t('common.version', { version: BUILD_VERSION })}
          </AppText>
        </View>
      ) : null}
    </>
  );

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      {isTabletLandscape ? (
        <View style={[styles.container, styles.scrollContentLandscape, headerTopStyle]}>
          {homeInnerContent}
        </View>
      ) : (
        <ScrollView
          style={styles.container}
          contentContainerStyle={[styles.scrollContent, headerTopStyle]}
          showsVerticalScrollIndicator={false}>
          {homeInnerContent}
        </ScrollView>
      )}
    </AppScreen>
  );
};

export default memo(HomeScreen);
