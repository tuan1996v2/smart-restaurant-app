import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import * as ExpoClipboard from 'expo-clipboard';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import AppInputSearch from '@/components/ui/appTextInput/AppInputSearch';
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
import type { Role, RoleResponse, UserResponse } from '@/api/types';
import { adminApi } from '../api/adminApi';
import { FLASHLIST_STABLE_CONFIG, mergeUniqueById } from '@/features/guest/utils/snapshotEquality';
import { createStaffManagementStyles } from './StaffManagementScreen.styles';

const PAGE_SIZE = 20;
const ROLE_SHEET_SNAP_POINTS = [0.55];
const CREATE_STAFF_SNAP_POINTS = [0.82];

let cachedRoles: RoleResponse[] = [];

const isSameRolesList = (a: RoleResponse[], b: RoleResponse[]): boolean => {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i].code !== b[i].code || a[i].label !== b[i].label) return false;
  }
  return true;
};

const isSameUsersList = (a: UserResponse[], b: UserResponse[]): boolean => {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (
      a[i].id !== b[i].id ||
      a[i].fullName !== b[i].fullName ||
      a[i].phone !== b[i].phone ||
      a[i].role !== b[i].role ||
      a[i].staffCode !== b[i].staffCode ||
      a[i].active !== b[i].active
    ) {
      return false;
    }
  }
  return true;
};

const StaffManagementScreen: React.FC = () => {
  const { t } = useTranslation();
  const styles = useStyles(createStaffManagementStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const { width } = useResponsive();
  const numColumns = width >= 720 ? 2 : 1;
  const hasLoadedRef = useRef(false);
  const isFirstFilterEffectRef = useRef(true);
  const isFetchingMoreRef = useRef(false);

  const [users, setUsers] = useState<UserResponse[]>([]);
  const [roles, setRoles] = useState<RoleResponse[]>(() => cachedRoles);
  const [keyword, setKeyword] = useState('');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<Role | undefined>(undefined);
  const [page, setPage] = useState(0);
  const [isLast, setIsLast] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Edit Role sheet
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
  const [nextRole, setNextRole] = useState<Role>('STAFF');

  // Edit Profile sheet
  const [editingProfileUser, setEditingProfileUser] = useState<UserResponse | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editPhone, setEditPhone] = useState('');

  // Create Staff sheet
  const [showCreateSheet, setShowCreateSheet] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newRole, setNewRole] = useState<Role>('WAITER');

  const fetchUsers = useCallback(
    async (nextPage: number, modeType: 'initial' | 'refresh' | 'more' | 'silent') => {
      if (modeType === 'more') {
        if (isFetchingMoreRef.current) return;
        isFetchingMoreRef.current = true;
        setIsLoadingMore(true);
      } else if (modeType === 'initial') {
        setIsLoading(true);
      } else if (modeType === 'refresh') {
        setIsRefreshing(true);
      }

      try {
        const shouldLoadRoles = nextPage === 0 && cachedRoles.length === 0;
        const [roleList, res] = await Promise.all([
          shouldLoadRoles ? adminApi.getRoles().catch(() => null) : Promise.resolve(null),
          adminApi.searchUsers({
            keyword: keyword.trim() || undefined,
            role: selectedRoleFilter,
            page: nextPage,
            size: PAGE_SIZE,
          }),
        ]);

        if (roleList) {
          cachedRoles = roleList;
          setRoles(prev => (isSameRolesList(prev, roleList) ? prev : roleList));
        }

        hasLoadedRef.current = true;
        if (nextPage === 0) {
          setUsers(prev => (isSameUsersList(prev, res.content) ? prev : res.content));
        } else {
          setUsers(prev => mergeUniqueById(prev, res.content));
        }
        setPage(res.page);
        setIsLast(res.last);
      } catch (error) {
        toast.error(normalizeApiError(error).message);
      } finally {
        if (modeType === 'more') {
          isFetchingMoreRef.current = false;
        }
        setIsLoading(false);
        setIsRefreshing(false);
        setIsLoadingMore(false);
      }
    },
    [keyword, selectedRoleFilter],
  );

  useEffect(() => {
    if (isFirstFilterEffectRef.current) {
      isFirstFilterEffectRef.current = false;
      fetchUsers(0, hasLoadedRef.current ? 'silent' : 'initial');
      return;
    }
    const timer = setTimeout(() => {
      fetchUsers(0, 'silent');
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  const handleOpenEditRole = useCallback((user: UserResponse) => {
    setEditingUser(user);
    setNextRole(user.role);
  }, []);

  const handleOpenEditProfile = useCallback((user: UserResponse) => {
    setEditingProfileUser(user);
    setEditFullName(user.fullName);
    setEditPhone(user.phone ?? '');
  }, []);

  const handleConfirmUpdateProfile = useCallback(async () => {
    if (!editingProfileUser) return;
    if (!editFullName.trim()) {
      toast.warning(t('auth.fullname_required'));
      return;
    }
    GlobalLoading.show(t('auth.updating_profile'));
    try {
      const updated = await adminApi.updateUserProfile(editingProfileUser.id, {
        fullName: editFullName.trim(),
        phone: editPhone.trim() || undefined,
      });
      setUsers(prev => prev.map(entry => (entry.id === updated.id ? updated : entry)));
      toast.success(t('auth.profile_updated'));
      setEditingProfileUser(null);
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      GlobalLoading.hide();
    }
  }, [editFullName, editPhone, editingProfileUser, t]);

  const handleDeleteUser = useCallback(
    (user: UserResponse) => {
      useAlertStore.getState().showAlert({
        title: t('admin.delete_staff_title'),
        content: t('admin.delete_staff_confirm', { name: user.fullName }),
        buttons: [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('admin.delete_staff_button'),
            onPress: async () => {
              GlobalLoading.show(t('admin.deleting_staff'));
              try {
                await adminApi.deleteUser(user.id);
                setUsers(prev => prev.filter(entry => entry.id !== user.id));
                toast.success(t('admin.staff_deleted'));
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
    [t],
  );

  const handleConfirmUpdateRole = useCallback(async () => {
    if (!editingUser) return;
    GlobalLoading.show(t('admin.updating_role'));
    try {
      const updated = await adminApi.updateUserRole(editingUser.id, nextRole);
      setUsers(prev => prev.map(entry => (entry.id === updated.id ? updated : entry)));
      toast.success(t('admin.role_updated'));
      setEditingUser(null);
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      GlobalLoading.hide();
    }
  }, [editingUser, nextRole, t]);

  const handleResetStaffCode = useCallback(
    (user: UserResponse) => {
      useAlertStore.getState().showAlert({
        title: t('admin.reset_staff_code_title'),
        content: t('admin.reset_staff_code_confirm', { name: user.fullName }),
        buttons: [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('admin.reset_staff_code_button'),
            onPress: async () => {
              GlobalLoading.show(t('admin.resetting_staff_code'));
              try {
                const updated = await adminApi.resetStaffCode(user.id);
                setUsers(prev => prev.map(entry => (entry.id === updated.id ? updated : entry)));
                toast.success(
                  t('admin.reset_staff_code_success', { code: updated.staffCode ?? '' }),
                );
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
    [t],
  );

  const handleOpenCreateSheet = useCallback(() => {
    setNewUsername('');
    setNewPassword('');
    setNewFullName('');
    setNewPhone('');
    setNewRole('WAITER');
    setShowCreateSheet(true);
  }, []);

  const handleCreateUser = useCallback(async () => {
    if (!newUsername.trim() || newPassword.trim().length < 6 || !newFullName.trim()) {
      toast.warning(t('admin.create_staff_invalid'));
      return;
    }

    GlobalLoading.show(t('admin.creating_staff'));
    try {
      await adminApi.createUser({
        username: newUsername.trim(),
        password: newPassword,
        fullName: newFullName.trim(),
        phone: newPhone.trim() || undefined,
        role: newRole,
      });
      toast.success(t('admin.staff_created'));
      setShowCreateSheet(false);
      fetchUsers(0, 'refresh');
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      GlobalLoading.hide();
    }
  }, [fetchUsers, newFullName, newPassword, newPhone, newRole, newUsername, t]);

  const handleCopyStaffCode = useCallback(
    async (code: string) => {
      await ExpoClipboard.setStringAsync(code);
      toast.success(t('auth.staff_code_copied', { code }));
    },
    [t],
  );

  const renderItem = useCallback(
    ({ item }: { item: UserResponse }) => (
      <View style={styles.cardWrapper}>
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.userInfo}>
              <AppText variant="h3">{item.fullName}</AppText>
              <AppText variant="caption" color="secondary">
                @{item.username}
                {item.phone ? ` • ${item.phone}` : ''}
              </AppText>
            </View>
            <AppTag
              label={item.active ? t('admin.active') : t('admin.inactive')}
              tone={item.active ? 'success' : 'neutral'}
              variant="soft"
              size="sm"
            />
          </View>

          <View style={styles.rowBetween}>
            <AppTag label={item.roleLabel} tone="primary" variant="outline" size="sm" />
            {item.staffCode ? (
              <AppTag
                label={t('admin.staff_code_badge', { code: item.staffCode })}
                tone="success"
                variant="soft"
                size="sm"
                onPress={() => handleCopyStaffCode(item.staffCode as string)}
              />
            ) : null}
          </View>

          <View style={styles.cardActions}>
            <AppButton
              title={t('admin.change_role')}
              size="sm"
              onPress={() => handleOpenEditRole(item)}
            />
            <AppButton
              title={t('admin.edit_profile')}
              size="sm"
              color={theme.info}
              onPress={() => handleOpenEditProfile(item)}
            />
            <AppButton
              title={t('admin.reset_staff_code_button')}
              size="sm"
              color={theme.warning}
              onPress={() => handleResetStaffCode(item)}
            />
            <AppButton
              title={t('admin.delete_staff_button')}
              size="sm"
              color={theme.error}
              onPress={() => handleDeleteUser(item)}
            />
          </View>
        </View>
      </View>
    ),
    [
      handleCopyStaffCode,
      handleDeleteUser,
      handleOpenEditProfile,
      handleOpenEditRole,
      handleResetStaffCode,
      styles,
      t,
      theme.error,
      theme.info,
      theme.warning,
    ],
  );

  const keyExtractor = useCallback((item: UserResponse) => String(item.id), []);
  const getItemType = useCallback((item: UserResponse) => item.role, []);
  const handleLoadMore = useCallback(() => {
    if (isLoading || isRefreshing || isLoadingMore || isLast || isFetchingMoreRef.current) return;
    fetchUsers(page + 1, 'more');
  }, [fetchUsers, isLast, isLoading, isLoadingMore, isRefreshing, page]);

  return (
    <AppScreen edges={['bottom']} backgroundColor={theme.background}>
      <View style={styles.container}>
        <AppHeader
          title={t('admin.staff_title')}
          subtitle={t('admin.staff_subtitle')}
          rightComponent={
            <AppTag
              label={t('admin.add_staff_short')}
              tone="primary"
              variant="solid"
              size="sm"
              onPress={handleOpenCreateSheet}
            />
          }
        />

        <View style={styles.filterSection}>
          <AppInputSearch
            value={keyword}
            onChangeText={setKeyword}
            placeholder={t('admin.search_staff_placeholder')}
          />

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}>
            <AppTag
              label={t('guest.filter_all')}
              size="sm"
              tone="primary"
              variant="soft"
              selected={selectedRoleFilter === undefined}
              onPress={() => setSelectedRoleFilter(undefined)}
            />
            {roles.map(role => (
              <AppTag
                key={role.code}
                label={role.label}
                size="sm"
                tone="primary"
                variant="soft"
                selected={selectedRoleFilter === role.code}
                onPress={() => setSelectedRoleFilter(role.code)}
              />
            ))}
          </ScrollView>
        </View>

        <FlashList
          data={users}
          numColumns={numColumns}
          key={numColumns}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          getItemType={getItemType}
          maintainVisibleContentPosition={FLASHLIST_STABLE_CONFIG}
          drawDistance={600}
          scrollEventThrottle={8}
          contentContainerStyle={styles.listContent}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.35}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => fetchUsers(0, 'refresh')}
              tintColor={theme.primary}
            />
          }
          ListEmptyComponent={
            isLoading ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator color={theme.primary} />
              </View>
            ) : (
              <EmptyState
                title={t('admin.empty_staff_title')}
                description={t('admin.empty_staff_desc')}
                actionLabel={t('guest.reload')}
                onAction={() => fetchUsers(0, 'refresh')}
              />
            )
          }
          ListFooterComponent={
            isLoadingMore ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator color={theme.primary} />
              </View>
            ) : null
          }
        />

        <AppBottomSheet
          visible={Boolean(editingUser)}
          onClose={() => setEditingUser(null)}
          title={t('admin.change_role_title')}
          subtitle={editingUser ? `${editingUser.fullName} (@${editingUser.username})` : undefined}
          snapPoints={ROLE_SHEET_SNAP_POINTS}>
          <View style={styles.sheetContent}>
            <View style={styles.roleChipsWrap}>
              {roles.map(role => (
                <AppTag
                  key={role.code}
                  label={role.label}
                  tone="primary"
                  variant="soft"
                  selected={nextRole === role.code}
                  onPress={() => setNextRole(role.code)}
                />
              ))}
            </View>
            <AppButton title={t('common.confirm')} onPress={handleConfirmUpdateRole} />
          </View>
        </AppBottomSheet>

        <AppBottomSheet
          visible={Boolean(editingProfileUser)}
          onClose={() => setEditingProfileUser(null)}
          title={t('admin.edit_profile_title')}
          subtitle={editingProfileUser ? `@${editingProfileUser.username}` : undefined}
          snapPoints={ROLE_SHEET_SNAP_POINTS}>
          <View style={styles.sheetContent}>
            <AppTextInput
              label={t('auth.fullname_label')}
              required
              value={editFullName}
              onChangeText={setEditFullName}
              containerStyle={styles.inputCompact}
            />
            <AppTextInput
              label={t('admin.phone_label')}
              value={editPhone}
              onChangeText={setEditPhone}
              keyboardType="phone-pad"
              containerStyle={styles.inputCompact}
            />
            <AppButton title={t('auth.save_profile')} onPress={handleConfirmUpdateProfile} />
          </View>
        </AppBottomSheet>

        <AppBottomSheet
          visible={showCreateSheet}
          onClose={() => setShowCreateSheet(false)}
          title={t('admin.create_staff_title')}
          snapPoints={CREATE_STAFF_SNAP_POINTS}>
          <View style={styles.sheetContent}>
            <AppTextInput
              label={t('auth.username_label')}
              required
              value={newUsername}
              onChangeText={setNewUsername}
              autoCapitalize="none"
              autoCorrect={false}
              containerStyle={styles.inputCompact}
            />
            <AppTextInput
              label={t('auth.password_label')}
              required
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              containerStyle={styles.inputCompact}
            />
            <AppTextInput
              label={t('auth.fullname_label')}
              required
              value={newFullName}
              onChangeText={setNewFullName}
              containerStyle={styles.inputCompact}
            />
            <AppTextInput
              label={t('admin.phone_label')}
              value={newPhone}
              onChangeText={setNewPhone}
              keyboardType="phone-pad"
              containerStyle={styles.inputCompact}
            />
            <AppText variant="label" color="secondary">
              {t('auth.role_label')}
            </AppText>
            <View style={styles.roleChipsWrap}>
              {roles.map(role => (
                <AppTag
                  key={role.code}
                  label={role.label}
                  tone="primary"
                  variant="soft"
                  selected={newRole === role.code}
                  onPress={() => setNewRole(role.code)}
                />
              ))}
            </View>
            <AppButton title={t('admin.create_staff_button')} onPress={handleCreateUser} />
          </View>
        </AppBottomSheet>
      </View>
    </AppScreen>
  );
};

export default memo(StaffManagementScreen);
