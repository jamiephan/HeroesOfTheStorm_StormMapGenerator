import { describe, expect, it } from 'vite-plus/test';
import {
  detectInitialLanguage,
  isSupportedLanguage,
  LANGUAGE_LABELS,
  SUPPORTED_LANGUAGES,
} from './index';
import en from './locales/en.json';
import es from './locales/es.json';

function collectLeafEntries(
  obj: Record<string, unknown>,
  prefix = '',
): Array<[string, string]> {
  const entries: Array<[string, string]> = [];
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      entries.push(...collectLeafEntries(value as Record<string, unknown>, path));
    } else {
      entries.push([path, String(value)]);
    }
  }
  return entries.sort(([a], [b]) => a.localeCompare(b));
}

function extractPlaceholders(text: string): string[] {
  return [...text.matchAll(/\{\{([^}]+)\}\}/g)].map((m) => m[1].trim()).sort();
}

describe('i18n locales and language detection', () => {
  it('keeps en.json and es.json keys and interpolation placeholders in parity', () => {
    const enEntries = collectLeafEntries(en);
    const esEntries = collectLeafEntries(es);

    expect(esEntries.map(([k]) => k)).toEqual(enEntries.map(([k]) => k));

    const esMap = new Map(esEntries);
    for (const [key, enVal] of enEntries) {
      const esVal = esMap.get(key) ?? '';
      expect(enVal.trim().length, `empty EN value for ${key}`).toBeGreaterThan(0);
      expect(esVal.trim().length, `empty ES value for ${key}`).toBeGreaterThan(0);
      expect(extractPlaceholders(esVal), `placeholder mismatch for ${key}`).toEqual(
        extractPlaceholders(enVal),
      );
    }
  });

  it('defines labels for all supported languages', () => {
    for (const lang of SUPPORTED_LANGUAGES) {
      expect(isSupportedLanguage(lang)).toBe(true);
      expect(LANGUAGE_LABELS[lang].length).toBeGreaterThan(0);
    }
    expect(isSupportedLanguage('fr')).toBe(false);
    expect(isSupportedLanguage(undefined)).toBe(false);
  });

  it('prefers stored language over browser language and falls back to en', () => {
    expect(detectInitialLanguage(null, 'es-MX')).toBe('es');
    expect(detectInitialLanguage('en', 'es-ES')).toBe('en');
    expect(detectInitialLanguage('es', 'en-US')).toBe('es');
    expect(detectInitialLanguage('de', 'es-AR')).toBe('es');
    expect(detectInitialLanguage('de', 'fr-FR')).toBe('en');
    expect(detectInitialLanguage(undefined, undefined)).toBe('en');
  });
});
