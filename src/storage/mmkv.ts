import { createMMKV, type MMKV } from 'react-native-mmkv';
import type { StateStorage } from 'zustand/middleware';

export const STORAGE_KEYS = {
  THEME: 'app.theme',
  AUTH: 'app.auth',
  LANGUAGE: 'app.language',
  FEATURE_FLAGS: 'app.feature_flags',
  DEV_OVERLAYS: 'app.dev_overlays.v3',
  GUEST_ORDER: 'app.guest_order',
  DEVICE_IDENTITY: 'app.device_identity',
} as const;

const DEFAULT_SECURE_KEY = 'smart-restaurant-app-secure-storage-v1';

let publicInstance: MMKV | null = null;
let secureInstance: MMKV | null = null;
let secureEncryptionKey: string = DEFAULT_SECURE_KEY;

/**
 * Kho lưu trữ công khai (theme, ngôn ngữ, UI preferences, cache không nhạy cảm).
 */
export const getMMKV = (): MMKV => {
  if (!publicInstance) {
    publicInstance = createMMKV({ id: 'app-public-storage' });
  }
  return publicInstance;
};

/**
 * Gọi ở bước bootstrap (ví dụ sau khi đọc master key từ iOS Keychain / Android Keystore)
 * để nâng cấp khóa mã hóa cho secureStorage trong môi trường Production.
 */
export const configureSecureStorageKey = (encryptionKey: string): void => {
  if (!encryptionKey || encryptionKey === secureEncryptionKey) return;
  secureEncryptionKey = encryptionKey;
  secureInstance = null;
};

/**
 * Kho lưu trữ mã hóa AES (dùng riêng cho accessToken, refreshToken, thông tin phiên đăng nhập).
 * Tách biệt hoàn toàn file storage với publicStorage để tránh clear cache làm mất phiên
 * và bảo vệ token ở mức OS filesystem.
 */
export const getSecureMMKV = (): MMKV => {
  if (!secureInstance) {
    secureInstance = createMMKV({
      id: 'app-secure-storage',
      encryptionKey: secureEncryptionKey,
    });
  }
  return secureInstance;
};

const createStorageHelpers = (getInstance: () => MMKV) => ({
  getString: (key: string): string | undefined => getInstance().getString(key),
  setString: (key: string, value: string): void => {
    getInstance().set(key, value);
  },
  getBoolean: (key: string): boolean | undefined => getInstance().getBoolean(key),
  setBoolean: (key: string, value: boolean): void => {
    getInstance().set(key, value);
  },
  getNumber: (key: string): number | undefined => getInstance().getNumber(key),
  setNumber: (key: string, value: number): void => {
    getInstance().set(key, value);
  },
  getObject: <T>(key: string): T | null => {
    const raw = getInstance().getString(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },
  setObject: <T>(key: string, value: T): void => {
    getInstance().set(key, JSON.stringify(value));
  },
  remove: (key: string): void => {
    getInstance().remove(key);
  },
  clearAll: (): void => {
    getInstance().clearAll();
  },
});

const createZustandStorage = (getInstance: () => MMKV): StateStorage => ({
  getItem: name => getInstance().getString(name) ?? null,
  setItem: (name, value) => {
    getInstance().set(name, value);
  },
  removeItem: name => {
    getInstance().remove(name);
  },
});

/**
 * Synchronous Nitro JSI Key-Value Storage helpers (Public — không nhạy cảm).
 */
export const publicStorage = createStorageHelpers(getMMKV);

/**
 * Alias tương thích ngược cho publicStorage.
 */
export const storage = publicStorage;

/**
 * Encrypted Nitro JSI Storage helpers (Auth tokens, credentials, PII).
 */
export const secureStorage = createStorageHelpers(getSecureMMKV);

/**
 * Zustand persist StateStorage adapter cho dữ liệu không nhạy cảm (Theme, Language, UI flags).
 */
export const mmkvStorage: StateStorage = createZustandStorage(getMMKV);

/**
 * Zustand persist StateStorage adapter có mã hóa AES (Auth session & tokens).
 */
export const secureMmkvStorage: StateStorage = createZustandStorage(getSecureMMKV);
