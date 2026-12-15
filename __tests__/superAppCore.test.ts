import { publicStorage, secureStorage, configureSecureStorageKey } from '@/storage/mmkv';
import analytics, { setAnalyticsProvider } from '@/utils/analytics';
import { useFeatureFlagStore } from '@/store/useFeatureFlagStore';
import { authApi } from '@/features/auth';
import apiClient from '@/api/apiClient';
import { ENDPOINTS } from '@/api/endpoints';

describe('Super App Core Infrastructure', () => {
  beforeEach(() => {
    publicStorage.clearAll();
    secureStorage.clearAll();
    setAnalyticsProvider(null);
    useFeatureFlagStore.setState({
      flags: {},
      isOffline: false,
      isMaintenanceMode: false,
      isForceUpdateRequired: false,
      storeUrl: '',
    });
  });

  describe('publicStorage vs encrypted secureStorage isolation', () => {
    it('keeps auth/secure data isolated when public cache is cleared', () => {
      publicStorage.setString('cache.home', 'cached-feed');
      secureStorage.setString('token.access', 'secret-jwt-123');

      publicStorage.clearAll();

      expect(publicStorage.getString('cache.home')).toBeUndefined();
      expect(secureStorage.getString('token.access')).toBe('secret-jwt-123');
    });

    it('re-initializes secure instance when encryption key is configured', () => {
      configureSecureStorageKey('custom-keychain-master-key-256');
      secureStorage.setString('pin', '9999');
      expect(secureStorage.getString('pin')).toBe('9999');
    });
  });

  describe('analytics facade', () => {
    it('delegates screen, event, userId, and reset to external provider', () => {
      const mockProvider = {
        trackScreen: jest.fn(),
        trackEvent: jest.fn(),
        setUserId: jest.fn(),
        reset: jest.fn(),
      };
      setAnalyticsProvider(mockProvider);

      analytics.trackScreen('LoginScreen', { source: 'home' });
      analytics.trackEvent('auth_login_success', { method: 'api' });
      analytics.setUserId('usr_42');
      analytics.reset();

      expect(mockProvider.trackScreen).toHaveBeenCalledWith('LoginScreen', { source: 'home' });
      expect(mockProvider.trackEvent).toHaveBeenCalledWith('auth_login_success', { method: 'api' });
      expect(mockProvider.setUserId).toHaveBeenCalledWith('usr_42');
      expect(mockProvider.reset).toHaveBeenCalledTimes(1);
    });
  });

  describe('useFeatureFlagStore & App Gates', () => {
    it('manages feature flags and runtime gate states cleanly', () => {
      const store = useFeatureFlagStore.getState();
      store.setFlags({ new_checkout: true, qr_pay: false });
      store.setFlag('qr_pay', true);
      store.setOffline(true);
      store.setMaintenance(true, 'Bảo trì định kỳ');
      store.setForceUpdate(true, { storeUrl: 'https://apps.apple.com/app/id123' });

      const updated = useFeatureFlagStore.getState();
      expect(updated.flags).toEqual({ new_checkout: true, qr_pay: true });
      expect(updated.isOffline).toBe(true);
      expect(updated.isMaintenanceMode).toBe(true);
      expect(updated.maintenanceMessage).toBe('Bảo trì định kỳ');
      expect(updated.isForceUpdateRequired).toBe(true);
      expect(updated.storeUrl).toBe('https://apps.apple.com/app/id123');

      updated.resetRuntimeGates();
      const afterReset = useFeatureFlagStore.getState();
      expect(afterReset.isOffline).toBe(false);
      expect(afterReset.isMaintenanceMode).toBe(false);
      expect(afterReset.isForceUpdateRequired).toBe(false);
      expect(afterReset.flags.new_checkout).toBe(true);
    });
  });

  describe('Feature-Sliced authApi', () => {
    it('calls ENDPOINTS.AUTH.LOGIN with skipAuth flag', async () => {
      const postSpy = jest.spyOn(apiClient, 'post').mockResolvedValueOnce({
        data: {
          success: true,
          message: 'Thành công',
          data: {
            accessToken: 'acc_1',
            username: 'chef_hung',
            fullName: 'Trần Văn Hùng',
            role: 'CHEF',
          },
        },
      });

      const res = await authApi.login({ username: 'chef_hung', password: 'secret' });

      expect(postSpy).toHaveBeenCalledWith(
        ENDPOINTS.AUTH.LOGIN,
        { username: 'chef_hung', password: 'secret' },
        { skipAuth: true },
      );
      expect(res.accessToken).toBe('acc_1');
      expect(res.role).toBe('CHEF');
      postSpy.mockRestore();
    });

    it('calls ENDPOINTS.AUTH.REGISTER with otp and skipAuth flag', async () => {
      const postSpy = jest.spyOn(apiClient, 'post').mockResolvedValueOnce({
        data: {
          success: true,
          message: 'Thành công',
          data: {
            accessToken: 'acc_reg',
            userId: 9,
            username: 'new_staff',
            fullName: 'Nhân Viên Mới',
            role: 'STAFF',
          },
        },
      });

      const res = await authApi.register({
        username: 'new_staff',
        password: 'password123',
        fullName: 'Nhân Viên Mới',
        otp: '123456',
      });

      expect(postSpy).toHaveBeenCalledWith(
        ENDPOINTS.AUTH.REGISTER,
        {
          username: 'new_staff',
          password: 'password123',
          fullName: 'Nhân Viên Mới',
          otp: '123456',
        },
        { skipAuth: true },
      );
      expect(res.userId).toBe(9);
      expect(res.role).toBe('STAFF');
      postSpy.mockRestore();
    });

    it('calls ENDPOINTS.USERS.MY_PASSWORD to change password with OTP', async () => {
      const patchSpy = jest.spyOn(apiClient, 'patch').mockResolvedValueOnce({
        data: {
          success: true,
          message: 'Đổi mật khẩu thành công',
          data: null,
        },
      });

      await authApi.changeMyPassword({
        oldPassword: 'old_password',
        newPassword: 'new_password',
        otp: '123456',
      });

      expect(patchSpy).toHaveBeenCalledWith(ENDPOINTS.USERS.MY_PASSWORD, {
        oldPassword: 'old_password',
        newPassword: 'new_password',
        otp: '123456',
      });
      patchSpy.mockRestore();
    });
  });
});
