export const GAME_STRING_LOCALES = [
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
] as const;

export type GameStringLocale = (typeof GAME_STRING_LOCALES)[number];

export type GameStringsByLocale = Partial<Record<GameStringLocale, string[]>>;

export interface GameStringLocaleInfo {
  code: GameStringLocale;
  canonical: string;
  label: string;
}

export const GAME_STRING_LOCALE_INFO: Record<GameStringLocale, GameStringLocaleInfo> = {
  dede: { code: 'dede', canonical: 'deDE', label: 'deDE — Deutsch' },
  enus: { code: 'enus', canonical: 'enUS', label: 'enUS — English (US)' },
  eses: { code: 'eses', canonical: 'esES', label: 'esES — Español (ES)' },
  esmx: { code: 'esmx', canonical: 'esMX', label: 'esMX — Español (MX)' },
  frfr: { code: 'frfr', canonical: 'frFR', label: 'frFR — Français' },
  itit: { code: 'itit', canonical: 'itIT', label: 'itIT — Italiano' },
  kokr: { code: 'kokr', canonical: 'koKR', label: 'koKR — 한국어' },
  plpl: { code: 'plpl', canonical: 'plPL', label: 'plPL — Polski' },
  ptbr: { code: 'ptbr', canonical: 'ptBR', label: 'ptBR — Português (BR)' },
  ruru: { code: 'ruru', canonical: 'ruRU', label: 'ruRU — Русский' },
  zhcn: { code: 'zhcn', canonical: 'zhCN', label: 'zhCN — 简体中文' },
  zhtw: { code: 'zhtw', canonical: 'zhTW', label: 'zhTW — 繁體中文' },
};

export interface GameStringValidationError {
  lineNumber: number;
  startColumn: number;
  endColumn: number;
  messageKey:
    | 'gameStrings.errorMissingSeparator'
    | 'gameStrings.errorEmptyKey'
    | 'gameStrings.errorNonAsciiKey';
}

export interface GameStringEntry {
  key: string;
  keyLower: string;
  value: string;
  valueLower: string;
}

export interface GameStringCatalog {
  entries: GameStringEntry[];
  byKey: Map<string, string[]>;
}

export type GameStringCompletionContext =
  | { kind: 'key'; prefix: string }
  | { kind: 'value'; key: string; prefix: string };

const PRINTABLE_ASCII_RE = /^[\x20-\x7E]+$/;

export function countLocaleLines(lines: string[] | undefined): number {
  if (!lines) return 0;
  let count = 0;
  for (const line of lines) {
    if (line.trim().length > 0) count++;
  }
  return count;
}

export function countGameStringLines(gameStrings: GameStringsByLocale): number {
  let total = 0;
  for (const locale of GAME_STRING_LOCALES) {
    total += countLocaleLines(gameStrings[locale]);
  }
  return total;
}

export function validateGameStrings(text: string): GameStringValidationError[] {
  const errors: GameStringValidationError[] = [];
  const lines = text.replace(/\r/g, '').split('\n');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim().length === 0) continue;

    const lineNumber = i + 1;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) {
      errors.push({
        lineNumber,
        startColumn: 1,
        endColumn: line.length + 1,
        messageKey: 'gameStrings.errorMissingSeparator',
      });
      continue;
    }

    if (eqIdx === 0) {
      errors.push({
        lineNumber,
        startColumn: 1,
        endColumn: 2,
        messageKey: 'gameStrings.errorEmptyKey',
      });
      continue;
    }

    const key = line.slice(0, eqIdx);
    if (!PRINTABLE_ASCII_RE.test(key)) {
      errors.push({
        lineNumber,
        startColumn: 1,
        endColumn: eqIdx + 1,
        messageKey: 'gameStrings.errorNonAsciiKey',
      });
    }
  }

  return errors;
}

export function parseGameStringCatalog(text: string): GameStringCatalog {
  const entries: GameStringEntry[] = [];
  const byKey = new Map<string, string[]>();
  const seenByKey = new Map<string, Set<string>>();
  const cleaned = text.startsWith('\uFEFF') ? text.slice(1) : text;

  for (const line of cleaned.split(/\r?\n/)) {
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx);
    const value = line.slice(eqIdx + 1);
    let seen = seenByKey.get(key);
    if (!seen) {
      seen = new Set<string>();
      seenByKey.set(key, seen);
      byKey.set(key, []);
    }
    if (seen.has(value)) continue;
    seen.add(value);
    byKey.get(key)?.push(value);
    entries.push({ key, keyLower: key.toLowerCase(), value, valueLower: value.toLowerCase() });
  }

  return { entries, byKey };
}

export function getGameStringCompletionContext(
  lineBeforeCursor: string,
): GameStringCompletionContext {
  const eqIdx = lineBeforeCursor.indexOf('=');
  if (eqIdx === -1) {
    return { kind: 'key', prefix: lineBeforeCursor };
  }
  return {
    kind: 'value',
    key: lineBeforeCursor.slice(0, eqIdx),
    prefix: lineBeforeCursor.slice(eqIdx + 1),
  };
}

export function findMatchingGameStringEntries(
  catalog: GameStringCatalog,
  prefix: string,
  limit = 100,
): GameStringEntry[] {
  const query = prefix.trim().toLowerCase();
  if (!query) {
    return catalog.entries.slice(0, limit);
  }

  // Ranking: key prefix > key substring > value substring (e.g. "(W)" or "Void Step").
  const prefixMatches: GameStringEntry[] = [];
  const substringMatches: GameStringEntry[] = [];
  const valueMatches: GameStringEntry[] = [];

  for (const entry of catalog.entries) {
    if (entry.keyLower.startsWith(query)) {
      prefixMatches.push(entry);
      if (prefixMatches.length >= limit) break;
    } else if (prefixMatches.length + substringMatches.length + valueMatches.length >= limit) {
      continue;
    } else if (entry.keyLower.includes(query)) {
      substringMatches.push(entry);
    } else if (entry.valueLower.includes(query)) {
      valueMatches.push(entry);
    }
  }

  return [...prefixMatches, ...substringMatches, ...valueMatches].slice(0, limit);
}

export function findMatchingGameStringValues(
  catalog: GameStringCatalog,
  key: string,
  prefix: string,
  limit = 100,
): string[] {
  const values = catalog.byKey.get(key);
  if (!values || values.length === 0) return [];

  const query = prefix.trim().toLowerCase();
  if (!query) {
    return values.slice(0, limit);
  }

  const prefixMatches: string[] = [];
  const substringMatches: string[] = [];

  for (const value of values) {
    const lower = value.toLowerCase();
    if (lower.startsWith(query)) {
      prefixMatches.push(value);
      if (prefixMatches.length >= limit) break;
    } else if (prefixMatches.length + substringMatches.length < limit && lower.includes(query)) {
      substringMatches.push(value);
    }
  }

  return [...prefixMatches, ...substringMatches].slice(0, limit);
}

const catalogCache = new Map<GameStringLocale, Promise<GameStringCatalog>>();

export function loadGameStringCatalog(locale: GameStringLocale): Promise<GameStringCatalog> {
  const cached = catalogCache.get(locale);
  if (cached) return cached;

  const promise = fetch(`/api/default/gamestrings/${locale}`)
    .then((res) => {
      if (!res.ok) {
        throw new Error(`Failed to fetch GameStrings catalog (${res.status}): ${locale}`);
      }
      return res.text();
    })
    .then((text) => parseGameStringCatalog(text))
    .catch((err) => {
      catalogCache.delete(locale);
      throw err;
    });

  catalogCache.set(locale, promise);
  return promise;
}
