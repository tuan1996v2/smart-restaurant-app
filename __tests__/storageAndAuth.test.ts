import { storage } from '@/storage/mmkv';
import { useAuthStore } from '@/store/useAuthStore';

describe('MMKV Storage & useAuthStore', () => {
  beforeEach(() => {
    storage.clearAll();
    useAuthStore.getState().clearSession();
  });

  it('reads and writes primitive and JSON objects synchronously', () => {
    storage.setString('k.str', 'hello');
    storage.setBoolean('k.bool', true);
    storage.setNumber('k.num', 42);
    storage.setObject('k.obj', { id: 'u1', role: 'admin' });

    expect(storage.getString('k.str')).toBe('hello');
    expect(storage.getBoolean('k.bool')).toBe(true);
    expect(storage.getNumber('k.num')).toBe(42);
    expect(storage.getObject<{ id: string; role: string }>('k.obj')).toEqual({
      id: 'u1',
      role: 'admin',
    });

    storage.remove('k.str');
    expect(storage.getString('k.str')).toBeUndefined();
  });

  it('manages auth session lifecycle cleanly', () => {
    useAuthStore.getState().setSession({
      accessToken: 'token-1',
      refreshToken: 'refresh-1',
      user: { id: 'admin', username: 'admin', fullName: 'Nguyễn Chủ Nhà Hàng', role: 'ADMIN' },
    });

    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().accessToken).toBe('token-1');

    useAuthStore.getState().updateTokens({ accessToken: 'token-2' });
    expect(useAuthStore.getState().accessToken).toBe('token-2');
    expect(useAuthStore.getState().refreshToken).toBe('refresh-1');

    useAuthStore.getState().clearSession();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().accessToken).toBeNull();
  });
});
