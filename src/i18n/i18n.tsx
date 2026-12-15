import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import { storage, STORAGE_KEYS } from '@/storage/mmkv';
import vi from './locales/vi.json';
import en from './locales/en.json';

export type SupportedLanguage = 'vi' | 'en';

export const getDeviceLanguage = (): SupportedLanguage => {
  const saved = storage.getString(STORAGE_KEYS.LANGUAGE);
  if (saved === 'vi' || saved === 'en') {
    return saved;
  }
  const locales = getLocales();
  const code = locales[0]?.languageCode;
  return code === 'en' ? 'en' : 'vi';
};

export const changeAppLanguage = async (lang: SupportedLanguage): Promise<void> => {
  storage.setString(STORAGE_KEYS.LANGUAGE, lang);
  await i18n.changeLanguage(lang);
};

const resources = {
  vi: { translation: vi },
  en: { translation: en },
};

i18n.use(initReactI18next).init({
  resources,
  lng: getDeviceLanguage(),
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: (typeof resources)['vi'];
  }
}

export default i18n;
