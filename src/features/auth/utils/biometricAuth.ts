import * as LocalAuthentication from 'expo-local-authentication';
import { secureStorage } from '@/storage/mmkv';

export const BIOMETRIC_ENABLED_KEY = 'app.security.biometric_enabled';
export const BIOMETRIC_CREDENTIALS_KEY = 'app.security.biometric_credentials';

export interface BiometricCredentials {
  username: string;
  password: string;
}

export interface BiometricCapability {
  hasHardware: boolean;
  enrolled: boolean;
  type: 'face' | 'fingerprint';
}

export const getBiometricCapability = async (): Promise<BiometricCapability> => {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    if (!hasHardware) {
      return { hasHardware: false, enrolled: false, type: 'fingerprint' };
    }
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
    const type = types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)
      ? 'face'
      : 'fingerprint';
    return { hasHardware, enrolled, type };
  } catch {
    return { hasHardware: false, enrolled: false, type: 'fingerprint' };
  }
};

export const isBiometricEnabled = (): boolean =>
  secureStorage.getBoolean(BIOMETRIC_ENABLED_KEY) ?? false;

export const getSavedBiometricCredentials = (): BiometricCredentials | null => {
  const creds = secureStorage.getObject<BiometricCredentials>(BIOMETRIC_CREDENTIALS_KEY);
  if (!creds?.username || !creds?.password) {
    return null;
  }
  return creds;
};

export const saveBiometricCredentials = (credentials: BiometricCredentials): void => {
  secureStorage.setObject(BIOMETRIC_CREDENTIALS_KEY, credentials);
  secureStorage.setBoolean(BIOMETRIC_ENABLED_KEY, true);
};

export const syncBiometricPasswordIfSaved = (username: string, newPassword: string): void => {
  const saved = getSavedBiometricCredentials();
  if (saved && saved.username.toLowerCase() === username.toLowerCase()) {
    secureStorage.setObject(BIOMETRIC_CREDENTIALS_KEY, {
      username: saved.username,
      password: newPassword,
    });
  }
};

export const clearBiometricCredentials = (): void => {
  secureStorage.remove(BIOMETRIC_CREDENTIALS_KEY);
  secureStorage.setBoolean(BIOMETRIC_ENABLED_KEY, false);
};

export const authenticateBiometric = async (
  promptMessage: string,
  cancelLabel: string,
): Promise<boolean> => {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel,
    });
    return result.success;
  } catch {
    return false;
  }
};
