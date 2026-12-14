import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json';
import es from './locales/es.json';

export const SUPPORTED_LANGUAGES = ['en', 'es'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  en: 'English',
  es: 'Español',
};

export const LANGUAGE_STORAGE_KEY = 'storm-map-generator-language';

export const isSupportedLanguage = (value: string | null | undefined): value is SupportedLanguage =>
  value !== null &&
  value !== undefined &&
  (SUPPORTED_LANGUAGES as readonly string[]).includes(value);

export const detectInitialLanguage = (
  stored?: string | null,
  navigatorLanguage?: string,
): SupportedLanguage => {
  if (isSupportedLanguage(stored)) {
    return stored;
  }
  const normalized = navigatorLanguage?.toLowerCase().split('-')[0];
  if (isSupportedLanguage(normalized)) {
    return normalized;
  }
  return 'en';
};

const getStoredLanguage = (): string | null => {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(LANGUAGE_STORAGE_KEY) : null;
  } catch {
    return null;
  }
};

const initialLanguage = detectInitialLanguage(
  getStoredLanguage(),
  typeof navigator !== 'undefined' ? navigator.language : undefined,
);

const syncDocumentMetadata = (lng: string) => {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lng;
    document.title = i18n.t('app.title', { lng });
  }
};

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    es: { translation: es },
  },
  lng: initialLanguage,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

syncDocumentMetadata(i18n.language);

i18n.on('languageChanged', (lng) => {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lng);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
  syncDocumentMetadata(lng);
});

export default i18n;
