import { Platform } from 'react-native';

export const ENV = 'development';
export const BASE_URL =
  Platform.OS === 'android' ? 'http://10.0.2.2:8080' : 'http://localhost:8080';
export const DOMAIN_IMAGE = 'https://cdn-dev.smartrestaurant.app/files/view?path=';
export const PRIVACY_POLICY_URL = 'https://smartrestaurant.app/privacy-policy';

export const BUILD_NAME = '-dev';
export const BUILD_VERSION = '1.0.0';
export const IS_DEV = true;
