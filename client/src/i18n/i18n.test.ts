import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vite-plus/test';
import i18n, {
  detectInitialLanguage,
  getUrlLanguage,
  isSupportedLanguage,
  LANGUAGE_LABELS,
  SUPPORTED_LANGUAGES,
} from './index';
import en from './locales/enus.json';

const PLURAL_SUFFIX_RE = /_(zero|one|two|few|many|other)$/;

const readLocale = (lang: string): Record<string, unknown> =>
  JSON.parse(
    fs.readFileSync(
      path.join(import.meta.dirname, 'locales', `${lang.replace('-', '').toLowerCase()}.json`),
      'utf8',
    ),
  );

function walkSourceFiles(dir: string, files: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkSourceFiles(full, files);
    } else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.test.ts')) {
      files.push(full);
    }
  }
  return files;
}

function collectLeafEntries(obj: Record<string, unknown>, prefix = ''): Array<[string, string]> {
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
  it.each(SUPPORTED_LANGUAGES)(
    'keeps %s keys, plurals and placeholders in parity with en-US',
    (lang) => {
      const enMap = new Map(collectLeafEntries(en));
      const pluralBases = new Set(
        [...enMap.keys()]
          .filter((k) => PLURAL_SUFFIX_RE.test(k))
          .map((k) => k.replace(PLURAL_SUFFIX_RE, '')),
      );
      const categories = new Intl.PluralRules(lang).resolvedOptions().pluralCategories;
      const expectedKeys = [
        ...[...enMap.keys()].filter((k) => !PLURAL_SUFFIX_RE.test(k)),
        ...[...pluralBases].flatMap((base) => categories.map((c) => `${base}_${c}`)),
      ].sort();

      const entries = collectLeafEntries(readLocale(lang));
      expect(entries.map(([k]) => k).sort()).toEqual(expectedKeys);

      // The product name is never translated.
      expect(new Map(entries).get('app.title')).toBe('Storm Map Generator');

      const tagsOf = (text: string) => (text.match(/<[^>]+>/g) ?? []).sort();
      for (const [key, value] of entries) {
        const enValue = enMap.get(key) ?? enMap.get(key.replace(PLURAL_SUFFIX_RE, '_other')) ?? '';
        expect(value.trim().length, `empty value for ${key}`).toBeGreaterThan(0);
        expect(extractPlaceholders(value), `placeholder mismatch for ${key}`).toEqual(
          extractPlaceholders(enValue),
        );
        expect(tagsOf(value), `tag mismatch for ${key}`).toEqual(tagsOf(enValue));
      }
    },
  );

  it('loads locales on demand and applies the plural rules of the language', async () => {
    await i18n.changeLanguage('ru-RU');
    const ruErrors = [1, 3, 5].map((count) => i18n.t('gameStrings.validationErrors', { count }));
    expect(ruErrors[0]).toContain('1 синтаксическая ошибка');
    expect(ruErrors[1]).toContain('3 синтаксические ошибки');
    expect(ruErrors[2]).toContain('5 синтаксических ошибок');

    for (const lang of SUPPORTED_LANGUAGES) {
      await i18n.changeLanguage(lang);
      expect(i18n.resolvedLanguage).toBe(lang);
      expect(i18n.t('dialogs.cancel')).toBe(
        (readLocale(lang).dialogs as Record<string, string>).cancel,
      );
    }
    await i18n.changeLanguage('en-US');
  });

  it('defines labels for all supported languages', () => {
    for (const lang of SUPPORTED_LANGUAGES) {
      expect(isSupportedLanguage(lang)).toBe(true);
      expect(LANGUAGE_LABELS[lang].length).toBeGreaterThan(0);
    }
    expect(isSupportedLanguage('nl-NL')).toBe(false);
    expect(isSupportedLanguage(undefined)).toBe(false);
  });

  it('prefers stored language over browser languages and falls back to en-US', () => {
    expect(detectInitialLanguage('en-US', ['es-ES'])).toBe('en-US');
    expect(detectInitialLanguage('nl', ['fr-CA'])).toBe('fr-FR');
    expect(detectInitialLanguage(null, ['nl-NL', 'de-AT', 'en-US'])).toBe('de-DE');
    expect(detectInitialLanguage(null, ['nl-NL'])).toBe('en-US');
    expect(detectInitialLanguage(undefined, undefined)).toBe('en-US');
  });

  it('reads the language from the locale URL parameter', () => {
    for (const lang of SUPPORTED_LANGUAGES) {
      expect(getUrlLanguage(`?locale=${lang.replace('-', '').toLowerCase()}`)).toBe(lang);
      expect(getUrlLanguage(`?a=1&locale=${lang}`)).toBe(lang);
    }
    expect(getUrlLanguage('?locale=zhTW')).toBe('zh-TW');
    expect(getUrlLanguage('')).toBeNull();
    expect(getUrlLanguage('?locale=')).toBe('en-US');
    expect(getUrlLanguage('?locale=xxxx')).toBe('en-US');
  });

  it('migrates language codes stored by earlier versions', () => {
    expect(detectInitialLanguage('en', ['de-DE'])).toBe('en-US');
    expect(detectInitialLanguage('es', ['de-DE'])).toBe('es-ES');
  });

  it.each([
    ['es-ES', 'es-ES'],
    ['es-AR', 'es-MX'],
    ['es-419', 'es-MX'],
    ['zh', 'zh-CN'],
    ['zh-SG', 'zh-CN'],
    ['zh-Hans-HK', 'zh-CN'],
    ['zh-HK', 'zh-TW'],
    ['zh-Hant', 'zh-TW'],
    ['pt-PT', 'pt-BR'],
    ['ko', 'ko-KR'],
    ['EN-gb', 'en-US'],
  ])('maps browser language %s to %s', (tag, expected) => {
    expect(detectInitialLanguage(null, [tag])).toBe(expected);
  });

  it('resolves every translation key referenced in client/src and uses only valid Trans tags', () => {
    const enMap = new Map(collectLeafEntries(en));
    const namespaces = new Set(Object.keys(en));
    const clientSrcDir = path.resolve(import.meta.dirname, '..');
    const missingKeys: string[] = [];

    for (const file of walkSourceFiles(clientSrcDir)) {
      const src = fs.readFileSync(file, 'utf8');
      for (const match of src.matchAll(/['"]([a-zA-Z0-9_]+\.[a-zA-Z0-9_]+)['"]/g)) {
        const key = match[1];
        const ns = key.split('.')[0];
        if (!namespaces.has(ns)) continue;
        if (!enMap.has(key) && !enMap.has(`${key}_one`)) {
          missingKeys.push(`${path.relative(clientSrcDir, file)}: ${key}`);
        }
      }
    }

    expect(missingKeys).toEqual([]);

    const allowedTags = new Set(['code', 'b', 'i', 'green', 'red', 'link1', 'link2']);
    for (const locale of SUPPORTED_LANGUAGES) {
      for (const [key, value] of collectLeafEntries(readLocale(locale))) {
        for (const match of value.matchAll(/<\/?([a-zA-Z0-9_]+)>/g)) {
          expect(
            allowedTags.has(match[1]),
            `unexpected <${match[1]}> tag in ${locale}:${key}`,
          ).toBe(true);
        }
      }
    }
  });
});
