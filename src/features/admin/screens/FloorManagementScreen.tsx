import React, { memo, useCallback, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect } from '@react-navigation/native';
import { FLASHLIST_STABLE_CONFIG, isSameFloorsList } from '@/features/guest/utils/snapshotEquality';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import AppTextInput from '@/components/ui/appTextInput/AppTextInput';
import AppBottomSheet from '@/components/ui/bottomSheet/AppBottomSheet';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import { toast, useAlertStore } from '@/components/ui/alert/useAlertStore';
import { GlobalLoading } from '@/store/useLoadingStore';
import { useStyles } from '@/theme/useStyles';
import { useResponsive } from '@/theme/Responsive';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { normalizeApiError } from '@/api/apiClient';
import type { FloorResponse } from '@/api/types';
import { adminApi } from '../api/adminApi';
import { createFloorManagementStyles } from './FloorManagementScreen.styles';

const FloorManagementScreen: React.FC = () => {
  const { t } = useTranslation();
  const hasLoadedRef = useRef(false);
  const styles = useStyles(createFloorManagementStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const { isTablet } = useResponsive();
  const numColumns = isTablet ? 2 : 1;

  const [floors, setFloors] = useState<FloorResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [showSheet, setShowSheet] = useState(false);
  const [editingFloor, setEditingFloor] = useState<FloorResponse | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [sortOrderInput, setSortOrderInput] = useState('0');

  const loadFloors = useCallback(
    async (fetchMode: 'initial' | 'refresh' | 'silent' = 'initial') => {
      if (fetchMode === 'refresh') {
        setIsRefreshing(true);
      } else if (fetchMode === 'initial') {
        setIsLoading(true);
      }
      try {
        const data = await adminApi.getFloors();
        hasLoadedRef.current = true;
        setFloors(prev => (isSameFloorsList(prev, data) ? prev : data));
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [],
  );

  useFocusEffect(
    useCallback(() => {
      loadFloors(hasLoadedRef.current ? 'silent' : 'initial');
    }, [loadFloors]),
  );

  const handleOpenCreate = useCallback(() => {
    setEditingFloor(null);
    setCodeInput('');
    setNameInput('');
    setSortOrderInput(String(floors.length + 1));
    setShowSheet(true);
  }, [floors.length]);

  const handleOpenEdit = useCallback((floor: FloorResponse) => {
    setEditingFloor(floor);
    setCodeInput(floor.code);
    setNameInput(floor.name);
    setSortOrderInput(String(floor.sortOrder ?? 0));
    setShowSheet(true);
  }, []);

  const handleSaveFloor = useCallback(async () => {
    const code = codeInput.trim().toUpperCase();
    const name = nameInput.trim();
    const sortOrder = Math.max(0, Number.parseInt(sortOrderInput.trim() || '0', 10) || 0);

    if (!code || !name) {
      toast.warning(t('floors.validation_required'));
      return;
    }

    GlobalLoading.show(t('floors.saving'));
    try {
      if (editingFloor) {
        await adminApi.updateFloor(editingFloor.id, { code, name, sortOrder });
        toast.success(t('floors.updated_success'));
      } else {
        await adminApi.createFloor({ code, name, sortOrder });
        toast.success(t('floors.created_success'));
      }
      setShowSheet(false);
      await loadFloors('silent');
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      GlobalLoading.hide();
    }
  }, [codeInput, editingFloor, loadFloors, nameInput, sortOrderInput, t]);

  const handleDeleteFloor = useCallback(
    (floor: FloorResponse) => {
      useAlertStore.getState().showAlert({
        title: t('floors.delete_confirm_title'),
        content: t('floors.delete_confirm_desc', { name: floor.name }),
        buttons: [
          {
            text: t('biometrics.cancel', { defaultValue: 'Hủy' }),
            style: 'cancel',
          },
          {
            text: t('admin.delete_staff_button'),
            style: 'destructive',
            onPress: async () => {
              GlobalLoading.show(t('floors.deleting'));
              try {
                await adminApi.deleteFloor(floor.id);
                toast.success(t('floors.deleted_success'));
                await loadFloors('silent');
              } catch (error) {
                toast.error(normalizeApiError(error).message);
              } finally {
                GlobalLoading.hide();
              }
            },
          },
        ],
      });
    },
    [loadFloors, t],
  );

  const renderItem = useCallback(
    ({ item }: { item: FloorResponse }) => (
      <View style={styles.cardWrapper}>
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.titleWrap}>
              <AppText variant="caption" color="secondary" weight="semibold">
                {item.code}
              </AppText>
              <AppText variant={isTablet ? 'h2' : 'h3'}>{item.name}</AppText>
            </View>
            <AppTag
              label={t('floors.table_count', { count: item.tableCount })}
              tone={item.tableCount > 0 ? 'primary' : 'neutral'}
              variant="soft"
              size={isTablet ? 'md' : 'sm'}
            />
          </View>

          <View style={styles.metaRow}>
            <AppText variant="bodySm" color="secondary">
              {t('floors.sort_order_value', { order: item.sortOrder })}
            </AppText>
          </View>

          <View style={styles.cardActions}>
            <AppButton
              title={t('floors.edit_cta')}
              size="sm"
              color={theme.info}
              onPress={() => handleOpenEdit(item)}
              style={styles.actionBtn}
            />
            <AppButton
              title={t('admin.delete_staff_button')}
              size="sm"
              color={theme.error}
              onPress={() => handleDeleteFloor(item)}
              style={styles.actionBtn}
            />
          </View>
        </View>
      </View>
    ),
    [handleDeleteFloor, handleOpenEdit, isTablet, styles, t, theme.error, theme.info],
  );

  const keyExtractor = useCallback((item: FloorResponse) => String(item.id), []);
  const getItemType = useCallback(() => 'floor', []);

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader
          title={t('floors.title')}
          subtitle={t('floors.subtitle')}
          rightComponent={
            <AppTag
              label={t('floors.add_short')}
              tone="primary"
              variant="solid"
              size={isTablet ? 'md' : 'sm'}
              onPress={handleOpenCreate}
            />
          }
        />

        {isLoading ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator color={theme.primary} />
          </View>
        ) : (
          <FlashList
            data={floors}
            numColumns={numColumns}
            key={`floors-${numColumns}`}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            getItemType={getItemType}
            maintainVisibleContentPosition={FLASHLIST_STABLE_CONFIG}
            drawDistance={600}
            scrollEventThrottle={8}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={() => loadFloors('refresh')}
                tintColor={theme.primary}
              />
            }
            ListEmptyComponent={
              <EmptyState
                title={t('floors.empty_title')}
                description={t('floors.empty_desc')}
                actionLabel={t('floors.add_cta')}
                onAction={handleOpenCreate}
              />
            }
          />
        )}

        <AppBottomSheet
          visible={showSheet}
          onClose={() => setShowSheet(false)}
          title={editingFloor ? t('floors.edit_title') : t('floors.add_title')}>
          <View style={styles.sheetContent}>
            <AppTextInput
              label={t('floors.code_label')}
              value={codeInput}
              onChangeText={setCodeInput}
              placeholder="F1, VIP, SV..."
              autoCapitalize="characters"
            />
            <AppTextInput
              label={t('floors.name_label')}
              value={nameInput}
              onChangeText={setNameInput}
              placeholder="Tầng 1, Sân vườn..."
            />
            <AppTextInput
              label={t('floors.sort_order_label')}
              value={sortOrderInput}
              onChangeText={setSortOrderInput}
              keyboardType="number-pad"
              placeholder="1"
            />
            <AppButton
              title={editingFloor ? t('floors.save_changes') : t('floors.add_cta')}
              size="lg"
              onPress={handleSaveFloor}
            />
          </View>
        </AppBottomSheet>
      </View>
    </AppScreen>
  );
};

export default memo(FloorManagementScreen);
