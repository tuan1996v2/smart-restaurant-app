import { Dimensions, Platform } from 'react-native';
import { storage, STORAGE_KEYS } from '@/storage/mmkv';

export interface DeviceIdentity {
  deviceId: string;
  deviceName: string;
}

const generateUuidV4 = (): string => {
  const randomHex = (count: number) => {
    let out = '';
    for (let i = 0; i < count; i += 1) {
      out += Math.floor(Math.random() * 16).toString(16);
    }
    return out;
  };
  const variant = (8 + Math.floor(Math.random() * 4)).toString(16);
  return `${randomHex(8)}-${randomHex(4)}-4${randomHex(3)}-${variant}${randomHex(3)}-${randomHex(
    12,
  )}`;
};

const resolveDefaultDeviceName = (deviceId: string): string => {
  const { width, height } = Dimensions.get('window');
  const shortSide = Math.min(width, height);
  const isTablet = shortSide >= 600;
  const suffix = deviceId.slice(-4).toUpperCase();

  if (Platform.OS === 'ios') {
    return `${isTablet ? 'iPad' : 'iPhone'} #${suffix}`;
  }
  return `${isTablet ? 'Android Tablet' : 'Android Mobile'} #${suffix}`;
};

/**
 * Returns a persistent unique deviceId + human-friendly deviceName stored in MMKV.
 */
export const getOrCreateDeviceIdentity = (): DeviceIdentity => {
  const cached = storage.getObject<DeviceIdentity>(STORAGE_KEYS.DEVICE_IDENTITY);
  if (cached?.deviceId && cached?.deviceName) {
    return cached;
  }

  const deviceId = cached?.deviceId || generateUuidV4();
  const deviceName = cached?.deviceName || resolveDefaultDeviceName(deviceId);
  const nextIdentity: DeviceIdentity = { deviceId, deviceName };
  storage.setObject(STORAGE_KEYS.DEVICE_IDENTITY, nextIdentity);
  return nextIdentity;
};
