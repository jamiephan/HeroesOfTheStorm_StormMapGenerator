import i18n, { type BackendModule } from 'i18next';
import { initReactI18next } from 'react-i18next';

import enus from './locales/enus.json';

// Full BCP-47 tags (rather than game codes such as "ruru"), as i18next relies on
// Intl.PluralRules and the browser relies on <html lang>.
export const SUPPORTED_LANGUAGES = [
  'de-DE',
  'en-US',
  'es-ES',
  'es-MX',
  'fr-FR',
  'it-IT',
  'ko-KR',
  'pl-PL',
  'pt-BR',
  'ru-RU',
  'zh-CN',
  'zh-TW',
] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const DEFAULT_LANGUAGE = 'en-US' satisfies SupportedLanguage;

export const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  'de-DE': 'Deutsch',
  'en-US': 'English',
  'es-ES': 'Español (España)',
  'es-MX': 'Español (Latinoamérica)',
  'fr-FR': 'Français',
  'it-IT': 'Italiano',
  'ko-KR': '한국어',
  'pl-PL': 'Polski',
  'pt-BR': 'Português (Brasil)',
  'ru-RU': 'Русский',
  'zh-CN': '简体中文',
  'zh-TW': '繁體中文',
};

// English is bundled as the fallback; every other language is fetched on demand.
const LOCALE_LOADERS: Record<
  Exclude<SupportedLanguage, typeof DEFAULT_LANGUAGE>,
  () => Promise<{ default: object }>
> = {
  'de-DE': () => import('./locales/dede.json'),
  'es-ES': () => import('./locales/eses.json'),
  'es-MX': () => import('./locales/esmx.json'),
  'fr-FR': () => import('./locales/frfr.json'),
  'it-IT': () => import('./locales/itit.json'),
  'ko-KR': () => import('./locales/kokr.json'),
  'pl-PL': () => import('./locales/plpl.json'),
  'pt-BR': () => import('./locales/ptbr.json'),
  'ru-RU': () => import('./locales/ruru.json'),
  'zh-CN': () => import('./locales/zhcn.json'),
  'zh-TW': () => import('./locales/zhtw.json'),
};

export const LANGUAGE_STORAGE_KEY = 'storm-map-generator-language';

export const isSupportedLanguage = (value: string | null | undefined): value is SupportedLanguage =>
  value !== null &&
  value !== undefined &&
  (SUPPORTED_LANGUAGES as readonly string[]).includes(value);

/** Maps a game code ("enus") or BCP-47 tag ("es-AR", "zh-Hant-HK", "de") to the closest supported language. */
export const matchLanguage = (tag: string | null | undefined): SupportedLanguage | null => {
  if (!tag) return null;
  const normalized = tag.toLowerCase();
  const gameCode = normalized.replace(/[-_]/g, '');
  const exact = SUPPORTED_LANGUAGES.find(
    (lang) => lang.replace('-', '').toLowerCase() === gameCode,
  );
  if (exact) return exact;

  const [base, ...subtags] = normalized.split('-');
  if (base === 'es') {
    // Bare "es" is also what earlier versions stored for the (European) Spanish locale.
    return subtags.length === 0 || subtags.includes('es') ? 'es-ES' : 'es-MX';
  }
  if (base === 'zh') {
    if (subtags.includes('hans')) return 'zh-CN';
    return subtags.some((s) => ['hant', 'tw', 'hk', 'mo'].includes(s)) ? 'zh-TW' : 'zh-CN';
  }
  return SUPPORTED_LANGUAGES.find((lang) => lang.split('-')[0] === base) ?? null;
};

export const detectInitialLanguage = (
  stored?: string | null,
  navigatorLanguages: readonly string[] = [],
): SupportedLanguage => {
  for (const tag of [stored, ...navigatorLanguages]) {
    const match = matchLanguage(tag);
    if (match) return match;
  }
  return DEFAULT_LANGUAGE;
};

const getStoredLanguage = (): string | null => {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(LANGUAGE_STORAGE_KEY) : null;
  } catch {
    return null;
  }
};

/** Reads the language from a `?locale=enus` query string; null when absent, English when invalid. */
export const getUrlLanguage = (search: string): SupportedLanguage | null => {
  const locale = new URLSearchParams(search).get('locale');
  return locale === null ? null : (matchLanguage(locale) ?? DEFAULT_LANGUAGE);
};

/** Language forced by the URL. It overrides, but never replaces, the stored preference. */
export const urlLanguage =
  typeof window !== 'undefined' ? getUrlLanguage(window.location.search) : null;

const initialLanguage =
  urlLanguage ??
  detectInitialLanguage(
    getStoredLanguage(),
    typeof navigator !== 'undefined' ? navigator.languages : undefined,
  );

const syncDocumentMetadata = (lng: string) => {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lng;
    document.title = i18n.t('app.title', { lng });
  }
};

const localeBackend: BackendModule = {
  type: 'backend',
  init: () => {},
  read: (language, _namespace, callback) => {
    if (!isSupportedLanguage(language) || language === DEFAULT_LANGUAGE) {
      callback(new Error(`No locale file for ${language}`), false);
      return;
    }
    LOCALE_LOADERS[language]().then(
      (mod) => callback(null, mod.default),
      (err: Error) => callback(err, false),
    );
  },
};

/** Resolves once the initial language is loaded; falls back to English if loading fails. */
export const i18nReady = i18n
  .use(localeBackend)
  .use(initReactI18next)
  .init({
    resources: {
      [DEFAULT_LANGUAGE]: { translation: enus },
    },
    partialBundledLanguages: true,
    supportedLngs: SUPPORTED_LANGUAGES,
    load: 'currentOnly',
    lng: initialLanguage,
    fallbackLng: DEFAULT_LANGUAGE,
    interpolation: {
      escapeValue: false,
    },
  })
  .then(() => {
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
  });

export default i18n;
