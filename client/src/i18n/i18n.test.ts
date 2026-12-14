import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vite-plus/test';
import {
  detectInitialLanguage,
  isSupportedLanguage,
  LANGUAGE_LABELS,
  SUPPORTED_LANGUAGES,
} from './index';
import en from './locales/en.json';
import es from './locales/es.json';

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
    for (const [locale, dict] of [
      ['en', en],
      ['es', es],
    ] as const) {
      for (const [key, value] of collectLeafEntries(dict)) {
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
