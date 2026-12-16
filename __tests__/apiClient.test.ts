import axios, { type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import { apiClient, ApiError, normalizeApiError, setRefreshTokenHandler } from '@/api/apiClient';
import { useGuestOrderStore } from '@/features/guest/store/useGuestOrderStore';
import { useAuthStore } from '@/store/useAuthStore';

describe('apiClient (Auth Header & 401 Refresh Token Queue)', () => {
  const originalAdapter = apiClient.defaults.adapter;

  beforeEach(() => {
    useAuthStore.getState().clearSession();
    useGuestOrderStore.getState().unbindTable();
    setRefreshTokenHandler(null);
  });

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
  });

  it('attaches Bearer token from useAuthStore automatically', async () => {
    useAuthStore.getState().setSession({ accessToken: 'access-abc', refreshToken: 'refresh-xyz' });

    let capturedAuth: string | undefined;
    apiClient.defaults.adapter = (async (config: InternalAxiosRequestConfig) => {
      capturedAuth = String(config.headers?.Authorization ?? '');
      return {
        data: { ok: true },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    }) as AxiosAdapter;

    const res = await apiClient.get('/users/me');
    expect(res.data).toEqual({ ok: true });
    expect(capturedAuth).toBe('Bearer access-abc');
  });

  it('queues concurrent 401 requests and refreshes token only once', async () => {
    useAuthStore.getState().setSession({ accessToken: 'expired-token', refreshToken: 'rt-1' });

    const refreshMock = jest.fn(async () => ({
      accessToken: 'fresh-token',
      refreshToken: 'rt-2',
    }));
    setRefreshTokenHandler(refreshMock);

    apiClient.defaults.adapter = (async (config: InternalAxiosRequestConfig) => {
      const auth = String(config.headers?.Authorization ?? '');
      if (auth === 'Bearer expired-token') {
        throw new axios.AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, undefined, {
          data: { message: 'Token expired' },
          status: 401,
          statusText: 'Unauthorized',
          headers: {},
          config,
        });
      }
      return {
        data: { url: config.url, auth },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    }) as AxiosAdapter;

    const [r1, r2] = await Promise.all([apiClient.get('/a'), apiClient.get('/b')]);

    expect(refreshMock).toHaveBeenCalledTimes(1);
    expect(r1.data).toEqual({ url: '/a', auth: 'Bearer fresh-token' });
    expect(r2.data).toEqual({ url: '/b', auth: 'Bearer fresh-token' });
    expect(useAuthStore.getState().accessToken).toBe('fresh-token');
    expect(useAuthStore.getState().refreshToken).toBe('rt-2');
  });

  it('attaches X-Device-Token when unauthenticated and clears table binding on 401', async () => {
    useGuestOrderStore.getState().applyDeviceBinding({
      tableId: 12,
      tableCode: '101',
      tableName: 'Bàn 01 - Tầng 1',
      area: 'Tầng 1',
      capacity: 4,
      status: 'AVAILABLE',
      statusLabel: 'Trống',
      deviceId: 'device-uuid-1',
      deviceName: 'iPad Pro',
      deviceToken: 'dev-token-xyz',
      boundByName: 'Nguyễn Quản Lý',
      boundByStaffCode: '123456',
      boundAt: '2026-12-15T08:00:00Z',
    });

    let capturedDeviceToken: string | undefined;
    apiClient.defaults.adapter = (async (config: InternalAxiosRequestConfig) => {
      capturedDeviceToken = String(config.headers?.['X-Device-Token'] ?? '');
      throw new axios.AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, undefined, {
        data: { message: 'Thiết bị đã bị thu hồi' },
        status: 401,
        statusText: 'Unauthorized',
        headers: {},
        config,
      });
    }) as AxiosAdapter;

    await expect(apiClient.get('/api/tables/12')).rejects.toMatchObject({
      status: 401,
    });

    expect(capturedDeviceToken).toBe('dev-token-xyz');
    expect(useGuestOrderStore.getState().deviceToken).toBeNull();
    expect(useGuestOrderStore.getState().boundTable).toBeNull();
  });

  it('clears stale boundTable missing deviceToken when unauthenticated request gets 401', async () => {
    useGuestOrderStore.getState().bindTable({
      id: 1,
      code: '101',
      name: 'Bàn 01 - Tầng 1',
      area: 'Tầng 1',
      capacity: 2,
      status: 'OCCUPIED',
      statusLabel: 'Đang có khách',
      activeOrderId: 9,
      paymentRequested: false,
    });

    apiClient.defaults.adapter = (async (config: InternalAxiosRequestConfig) => {
      throw new axios.AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, undefined, {
        data: { message: 'Thiếu header X-Device-Token của thiết bị iPad tại bàn' },
        status: 401,
        statusText: 'Unauthorized',
        headers: {},
        config,
      });
    }) as AxiosAdapter;

    await expect(apiClient.post('/api/orders/9/request-payment')).rejects.toMatchObject({
      status: 401,
    });

    expect(useGuestOrderStore.getState().boundTable).toBeNull();
    expect(useGuestOrderStore.getState().deviceToken).toBeNull();
  });

  it('normalizes errors into ApiError', () => {
    const normalized = normalizeApiError(new Error('Boom'));
    expect(normalized).toBeInstanceOf(ApiError);
    expect(normalized.message).toBe('Boom');
  });
});
