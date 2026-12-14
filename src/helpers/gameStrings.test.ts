import { describe, expect, it } from 'vite-plus/test';
import {
  countNormalizedGameStringLines,
  GAME_STRING_LOCALE_CANONICAL,
  GAME_STRING_LOCALES,
  isGameStringLocale,
  normalizeGameStrings,
} from './gameStrings.js';

describe('server gameStrings helpers', () => {
  it('supports all 12 expected locales with canonical casing', () => {
    expect(GAME_STRING_LOCALES).toEqual([
      'dede',
      'enus',
      'eses',
      'esmx',
      'frfr',
      'itit',
      'kokr',
      'plpl',
      'ptbr',
      'ruru',
      'zhcn',
      'zhtw',
    ]);
    for (const locale of GAME_STRING_LOCALES) {
      expect(isGameStringLocale(locale)).toBe(true);
      expect(isGameStringLocale(GAME_STRING_LOCALE_CANONICAL[locale])).toBe(true);
    }
    expect(isGameStringLocale('jajp')).toBe(false);
  });

  it('normalizes legacy string arrays into enus and omits empty/whitespace-only lines', () => {
    expect(normalizeGameStrings(['', '   ', '\t'])).toEqual({});
    expect(normalizeGameStrings(['', 'DocInfo/Name=Test', '   ', 'Foo/Bar=Baz'])).toEqual({
      enus: ['DocInfo/Name=Test', 'Foo/Bar=Baz'],
    });
  });

  it('normalizes multi-locale objects and counts non-empty lines', () => {
    const normalized = normalizeGameStrings({
      enus: ['DocInfo/Name=Hello', '   '],
      dede: ['   ', ''],
      zhcn: ['DocInfo/Name=你好'],
    });
    expect(normalized).toEqual({
      enus: ['DocInfo/Name=Hello'],
      zhcn: ['DocInfo/Name=你好'],
    });
    expect(countNormalizedGameStringLines(normalized)).toBe(2);
  });
});
