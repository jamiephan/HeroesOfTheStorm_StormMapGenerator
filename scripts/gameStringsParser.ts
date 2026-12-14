export const SUPPORTED_GAME_STRING_LOCALES = [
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

export type GameStringLocale = (typeof SUPPORTED_GAME_STRING_LOCALES)[number];

export interface GameStringsFileInput {
  filePath: string;
  content: string;
}

const localeSet = new Set<string>(SUPPORTED_GAME_STRING_LOCALES);
const GAME_STRINGS_PATH_RE = /(?:^|\/)([a-z]{4})\.stormdata\/localizeddata\/gamestrings\.txt$/;
const PRINTABLE_ASCII_RE = /^[\x20-\x7E]+$/;

export function getLocaleForGameStringsPath(filePath: string): GameStringLocale | null {
  const normalized = filePath.replace(/\\/g, '/').toLowerCase();
  const match = GAME_STRINGS_PATH_RE.exec(normalized);
  if (!match) return null;
  const locale = match[1];
  return localeSet.has(locale) ? (locale as GameStringLocale) : null;
}

function getModPriority(filePath: string): number {
  const lower = filePath.replace(/\\/g, '/').toLowerCase();
  if (lower.startsWith('mods/core.stormmod/')) return 0;
  if (lower.startsWith('mods/heroes.stormmod/')) return 1;
  if (lower.startsWith('mods/heroesdata.stormmod/')) return 2;
  if (lower.startsWith('mods/heromods/')) return 3;
  if (lower.startsWith('mods/heroesmapmods/')) return 4;
  if (lower.startsWith('mods/heroesbrawlmods/')) return 5;
  return 6;
}

export function parseGameStringsContent(content: string): Array<[string, string]> {
  const entries: Array<[string, string]> = [];
  const cleaned = content.startsWith('\uFEFF') ? content.slice(1) : content;

  for (const rawLine of cleaned.split(/\r?\n/)) {
    const eqIdx = rawLine.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = rawLine.slice(0, eqIdx);
    if (!PRINTABLE_ASCII_RE.test(key)) continue;
    const value = rawLine.slice(eqIdx + 1);
    entries.push([key, value]);
  }

  return entries;
}

export function mergeGameStringsFiles(
  files: GameStringsFileInput[],
): Record<GameStringLocale, string> {
  const grouped = new Map<GameStringLocale, GameStringsFileInput[]>();
  for (const locale of SUPPORTED_GAME_STRING_LOCALES) {
    grouped.set(locale, []);
  }

  for (const file of files) {
    const locale = getLocaleForGameStringsPath(file.filePath);
    if (!locale) continue;
    grouped.get(locale)?.push(file);
  }

  const output = {} as Record<GameStringLocale, string>;

  for (const locale of SUPPORTED_GAME_STRING_LOCALES) {
    const localeFiles = grouped.get(locale) ?? [];
    localeFiles.sort((a, b) => {
      const priorityDiff = getModPriority(a.filePath) - getModPriority(b.filePath);
      if (priorityDiff !== 0) return priorityDiff;
      return a.filePath.toLowerCase().localeCompare(b.filePath.toLowerCase());
    });

    const merged = new Map<string, Set<string>>();
    for (const file of localeFiles) {
      const parsed = parseGameStringsContent(file.content);
      for (const [key, value] of parsed) {
        let values = merged.get(key);
        if (!values) {
          values = new Set<string>();
          merged.set(key, values);
        }
        values.add(value);
      }
    }

    const sortedKeys = [...merged.keys()].sort((a, b) => a.localeCompare(b));
    const lines: string[] = [];
    for (const key of sortedKeys) {
      const values = [...(merged.get(key) ?? [])].sort((a, b) => a.localeCompare(b));
      for (const value of values) {
        lines.push(`${key}=${value}`);
      }
    }
    output[locale] = lines.length > 0 ? `${lines.join('\n')}\n` : '';
  }

  return output;
}
