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

export const GAME_STRING_LOCALE_CANONICAL: Record<GameStringLocale, string> = {
  dede: 'deDE',
  enus: 'enUS',
  eses: 'esES',
  esmx: 'esMX',
  frfr: 'frFR',
  itit: 'itIT',
  kokr: 'koKR',
  plpl: 'plPL',
  ptbr: 'ptBR',
  ruru: 'ruRU',
  zhcn: 'zhCN',
  zhtw: 'zhTW',
};

export const GAME_STRING_LINE_PATTERN = '^(?:\\s*|[\\x20-\\x7E]+=.*)$';

export type GameStringInput = string[] | Partial<Record<GameStringLocale, string[]>>;

const localeSet = new Set<string>(GAME_STRING_LOCALES);

export function isGameStringLocale(value: string): value is GameStringLocale {
  return localeSet.has(value.toLowerCase());
}

export function normalizeGameStrings(
  input: GameStringInput,
): Partial<Record<GameStringLocale, string[]>> {
  const result: Partial<Record<GameStringLocale, string[]>> = {};

  if (Array.isArray(input)) {
    const nonEmpty = input.filter((line) => line.trim().length > 0);
    if (nonEmpty.length > 0) {
      result.enus = nonEmpty;
    }
    return result;
  }

  for (const locale of GAME_STRING_LOCALES) {
    const lines = input[locale];
    if (!Array.isArray(lines)) continue;
    const nonEmpty = lines.filter((line) => line.trim().length > 0);
    if (nonEmpty.length > 0) {
      result[locale] = nonEmpty;
    }
  }

  return result;
}

export function countNormalizedGameStringLines(
  normalized: Partial<Record<GameStringLocale, string[]>>,
): number {
  let count = 0;
  for (const lines of Object.values(normalized)) {
    if (lines) count += lines.length;
  }
  return count;
}
