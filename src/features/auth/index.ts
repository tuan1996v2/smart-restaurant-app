export { default as LoginScreen } from './screens/LoginScreen';
export { default as RegisterScreen } from './screens/RegisterScreen';
export { default as ChangePasswordScreen } from './screens/ChangePasswordScreen';
export { default as ProfileScreen } from './screens/ProfileScreen';
export { authApi } from './api/authApi';
export type { PublicRequestConfig } from './api/authApi';
export {
  authenticateBiometric,
  BIOMETRIC_CREDENTIALS_KEY,
  BIOMETRIC_ENABLED_KEY,
  clearBiometricCredentials,
  getBiometricCapability,
  getSavedBiometricCredentials,
  isBiometricEnabled,
  saveBiometricCredentials,
} from './utils/biometricAuth';
