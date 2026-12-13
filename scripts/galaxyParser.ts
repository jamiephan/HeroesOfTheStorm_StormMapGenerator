import type {
  LibEntry,
  LibOptionDefinition,
  LibSection,
  LibsFile,
} from '../src/defaultSettings/index.ts';

export type LibOptionType = LibOptionDefinition['type'];

export interface ConstDeclaration {
  type: LibOptionType;
  raw: string;
}

export interface GalaxyFilePair {
  headerPath: string;
  headerContent: string;
  implContent: string | null;
}

export interface SectionConfig {
  prefix: string;
  title: string;
  lib: string;
}

export const SECTION_CONFIGS: readonly SectionConfig[] = [
  {
    prefix: 'mods/core.stormmod/',
    title: 'Built-In',
    lib: 'core.stormmod',
  },
  {
    prefix: 'mods/heroesdata.stormmod/',
    title: 'Core',
    lib: 'heroesdata.stormmod',
  },
  {
    prefix: 'mods/heromods/',
    title: 'Heroes',
    lib: 'heromods/*.stormmod',
  },
  {
    prefix: 'mods/heroesmapmods/battlegroundmapmods/',
    title: 'Maps',
    lib: 'heroesmapmods/battlegroundmapmods/*.stormmod',
  },
  {
    prefix: 'mods/heroesbrawlmods/',
    title: 'Brawl',
    lib: 'heroesbrawlmods/*.stormmod',
  },
];

const SUPPORTED_TYPES_PATTERN = 'bool|int|fixed|string|text|color|point|abilcmd|soundlink';
const CONST_DECL_RE = new RegExp(`^const\\s+(${SUPPORTED_TYPES_PATTERN})\\s+([A-Za-z0-9_]+)\\s*=\\s*(.+?);`);
const VAR_DECL_RE = new RegExp(`^(${SUPPORTED_TYPES_PATTERN})\\s+(([A-Za-z0-9_]+)_gv_[A-Za-z0-9_]+)\\s*;`);

const TYPE_SORT_ORDER: Record<LibOptionType, number> = {
  bool: 0,
  int: 1,
  fixed: 2,
  string: 3,
  text: 4,
  color: 5,
  point: 6,
  abilcmd: 7,
  soundlink: 8,
};

export function parseBuildId(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('buildid.txt is empty');
  }
  const match = trimmed.match(/^B?(\d+)$/i);
  return match ? match[1] : trimmed;
}

export function parseCdnVersion(versionsTable: string, region = 'us'): string {
  const lines = versionsTable
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'));

  if (lines.length < 2) {
    throw new Error('CASC versions table is empty or missing data rows');
  }

  const headers = lines[0].split('|').map((col) => col.split('!')[0].trim().toLowerCase());
  const regionIdx = headers.indexOf('region');
  const versionIdx = headers.indexOf('versionsname');

  if (versionIdx === -1) {
    throw new Error('CASC versions table is missing VersionsName column');
  }

  const dataRows = lines.slice(1).map((line) => line.split('|'));
  const targetRow =
    (regionIdx !== -1
      ? dataRows.find((row) => row[regionIdx]?.trim().toLowerCase() === region.toLowerCase())
      : undefined) ?? dataRows[0];

  const versionName = targetRow?.[versionIdx]?.trim();
  if (!versionName) {
    throw new Error(`Unable to read VersionsName for region "${region}"`);
  }

  return versionName.startsWith('v') ? versionName : `v${versionName}`;
}

export function getSectionForPath(filePath: string): SectionConfig | null {
  const normalized = filePath.replace(/\\/g, '/').toLowerCase();
  return SECTION_CONFIGS.find((section) => normalized.startsWith(section.prefix)) ?? null;
}

export function extractConstValues(
  headerContent: string,
  constMap: Map<string, ConstDeclaration>,
): void {
  for (const line of headerContent.split(/\r?\n/)) {
    const match = line.match(CONST_DECL_RE);
    if (match) {
      constMap.set(match[2], {
        type: match[1] as LibOptionType,
        raw: match[3].trim(),
      });
    }
  }
}

function getZeroDefault(type: LibOptionType): boolean | number | string {
  switch (type) {
    case 'bool':
      return false;
    case 'int':
    case 'fixed':
      return 0;
    case 'color':
      return '#000000';
    case 'string':
    case 'text':
    case 'point':
    case 'abilcmd':
    case 'soundlink':
      return '';
  }
}

function parseQuotedString(raw: string): string | null {
  if (!/^"(?:[^"\\]|\\.)*"$/.test(raw)) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return typeof parsed === 'string' ? parsed : null;
  } catch {
    return raw.slice(1, -1);
  }
}

function galaxyColorPercentToHex(rPct: number, gPct: number, bPct: number): string {
  const toHexByte = (pct: number) =>
    Math.max(0, Math.min(255, Math.round((pct / 100) * 255)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHexByte(rPct)}${toHexByte(gPct)}${toHexByte(bPct)}`;
}

function evaluateSimpleArithmetic(expr: string): number | null {
  const unwrapped = expr.replace(/^\((.+)\)$/, '$1').trim();
  const match = unwrapped.match(/^(-?\d+(?:\.\d+)?)\s*([+\-*/])\s*(-?\d+(?:\.\d+)?)$/);
  if (!match) {
    return null;
  }
  const left = Number.parseFloat(match[1]);
  const op = match[2];
  const right = Number.parseFloat(match[3]);
  switch (op) {
    case '+':
      return left + right;
    case '-':
      return left - right;
    case '*':
      return left * right;
    case '/':
      return right === 0 ? null : left / right;
    default:
      return null;
  }
}

function parseLiteralValue(
  type: LibOptionType,
  raw: string,
): { ok: true; value: boolean | number | string } | { ok: false } {
  const trimmed = raw.trim();

  if (type === 'bool') {
    if (trimmed === 'true') return { ok: true, value: true };
    if (trimmed === 'false') return { ok: true, value: false };
    return { ok: false };
  }

  if (type === 'int') {
    if (/^-?\d+$/.test(trimmed)) {
      return { ok: true, value: Number.parseInt(trimmed, 10) };
    }
    const computed = evaluateSimpleArithmetic(trimmed);
    if (computed !== null && Number.isInteger(computed)) {
      return { ok: true, value: computed };
    }
    return { ok: false };
  }

  if (type === 'fixed') {
    if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) {
      return { ok: true, value: Number.parseFloat(trimmed) };
    }
    const computed = evaluateSimpleArithmetic(trimmed);
    if (computed !== null && Number.isFinite(computed)) {
      return { ok: true, value: computed };
    }
    return { ok: false };
  }

  if (type === 'string') {
    if (trimmed === 'null') {
      return { ok: true, value: '' };
    }
    const parsed = parseQuotedString(trimmed);
    if (parsed !== null) {
      return { ok: true, value: parsed };
    }
    return { ok: false };
  }

  if (type === 'text') {
    if (trimmed === 'null') {
      return { ok: true, value: '' };
    }
    const textMatch = trimmed.match(/^StringToText\s*\(\s*("(?:[^"\\]|\\.)*")\s*\)$/);
    if (textMatch) {
      const parsed = parseQuotedString(textMatch[1]);
      if (parsed !== null) {
        return { ok: true, value: parsed };
      }
    }
    return { ok: false };
  }

  if (type === 'color') {
    const colorMatch = trimmed.match(
      /^Color(?:WithAlpha)?\s*\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)(?:\s*,\s*-?\d+(?:\.\d+)?)?\s*\)$/,
    );
    if (colorMatch) {
      return {
        ok: true,
        value: galaxyColorPercentToHex(
          Number.parseFloat(colorMatch[1]),
          Number.parseFloat(colorMatch[2]),
          Number.parseFloat(colorMatch[3]),
        ),
      };
    }
    return { ok: false };
  }

  if (type === 'point') {
    if (trimmed === 'null') {
      return { ok: true, value: '' };
    }
    const pointMatch = trimmed.match(/^Point\s*\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)$/);
    if (pointMatch) {
      return {
        ok: true,
        value: `${Number.parseFloat(pointMatch[1])},${Number.parseFloat(pointMatch[2])}`,
      };
    }
    return { ok: false };
  }

  if (type === 'abilcmd') {
    if (trimmed === 'null') {
      return { ok: true, value: '' };
    }
    const abilMatch = trimmed.match(
      /^AbilityCommand\s*\(\s*("(?:[^"\\]|\\.)*")\s*,\s*(-?\d+)\s*\)$/,
    );
    if (abilMatch) {
      const parsed = parseQuotedString(abilMatch[1]);
      if (parsed !== null) {
        return { ok: true, value: `${parsed},${Number.parseInt(abilMatch[2], 10)}` };
      }
    }
    return { ok: false };
  }

  if (type === 'soundlink') {
    if (trimmed === 'null') {
      return { ok: true, value: '' };
    }
    const soundMatch = trimmed.match(
      /^SoundLink\s*\(\s*("(?:[^"\\]|\\.)*")\s*,\s*(-?\d+)\s*\)$/,
    );
    if (soundMatch) {
      const parsed = parseQuotedString(soundMatch[1]);
      if (parsed !== null) {
        return { ok: true, value: `${parsed},${Number.parseInt(soundMatch[2], 10)}` };
      }
    }
    return { ok: false };
  }

  return { ok: false };
}

function parseInitAssignments(implContent: string | null): Map<string, string> {
  const assignments = new Map<string, string>();
  if (!implContent) {
    return assignments;
  }

  const initBodyMatch = implContent.match(
    /void\s+[A-Za-z0-9_]+_InitVariables\s*\(\s*\)\s*\{([\s\S]*?)^\}/m,
  );
  if (!initBodyMatch) {
    return assignments;
  }

  for (const line of initBodyMatch[1].split(/\r?\n/)) {
    // Only match top-level scalar assignments inside InitVariables() (4-space indent, no array index)
    const match = line.match(/^ {4}([A-Za-z0-9_]+_gv_[A-Za-z0-9_]+)\s*=\s*(.+?);/);
    if (match) {
      assignments.set(match[1], match[2].trim());
    }
  }

  return assignments;
}

export function parseGalaxyLibrary(
  headerPath: string,
  headerContent: string,
  implContent: string | null,
  constMap: ReadonlyMap<string, ConstDeclaration>,
): LibEntry | null {
  const titleMatch = headerContent.match(/^\/\/\s*Library:\s*(.+)$/m);
  const initMatch = headerContent.match(/^void\s+([A-Za-z0-9_]+)_InitVariables\s*\(\s*\)\s*;/m);

  let libName = initMatch?.[1] ?? null;
  const declaredVars: Array<{ type: LibOptionType; name: string }> = [];

  for (const line of headerContent.split(/\r?\n/)) {
    // Match ONLY non-const, non-array, top-level scalar global variables (_gv_)
    const match = line.match(VAR_DECL_RE);
    if (!match) {
      continue;
    }
    const type = match[1] as LibOptionType;
    const name = match[2];
    if (!libName) {
      libName = match[3];
    }
    declaredVars.push({ type, name });
  }

  if (!libName || declaredVars.length === 0) {
    return null;
  }

  const initAssignments = parseInitAssignments(implContent);

  const options: LibOptionDefinition[] = declaredVars.map(({ type, name }) => {
    let defaultValue = getZeroDefault(type);
    const rawInit = initAssignments.get(name);

    if (rawInit !== undefined) {
      const literal = parseLiteralValue(type, rawInit);
      if (literal.ok) {
        defaultValue = literal.value;
      } else {
        const constDecl = constMap.get(rawInit);
        if (constDecl) {
          const resolved = parseLiteralValue(type, constDecl.raw);
          if (resolved.ok) {
            defaultValue = resolved.value;
          }
        }
      }
    }

    return {
      name,
      default: defaultValue,
      type,
    };
  });

  // Sort by type (bool, int, fixed, string), preserving declaration order within each type
  options.sort((a, b) => TYPE_SORT_ORDER[a.type] - TYPE_SORT_ORDER[b.type]);

  const fallbackTitle = headerPath
    .replace(/\\/g, '/')
    .split('/')
    .pop()!
    .replace(/_h\.galaxy$/i, '');

  return {
    title: titleMatch?.[1].trim() || fallbackTitle,
    lib: libName,
    options,
  };
}

export function buildLibsData(build: string, files: readonly GalaxyFilePair[]): LibsFile {
  const sortedFiles = [...files].sort((a, b) =>
    a.headerPath.toLowerCase().localeCompare(b.headerPath.toLowerCase()),
  );

  const constMap = new Map<string, ConstDeclaration>();
  for (const file of sortedFiles) {
    extractConstValues(file.headerContent, constMap);
  }

  const sectionBuckets = new Map<string, { config: SectionConfig; libraries: LibEntry[] }>();
  const seenLibsBySection = new Map<string, Set<string>>();

  for (const config of SECTION_CONFIGS) {
    sectionBuckets.set(config.prefix, { config, libraries: [] });
    seenLibsBySection.set(config.prefix, new Set());
  }

  for (const file of sortedFiles) {
    const section = getSectionForPath(file.headerPath);
    if (!section) {
      continue;
    }

    const entry = parseGalaxyLibrary(
      file.headerPath,
      file.headerContent,
      file.implContent,
      constMap,
    );
    if (!entry) {
      continue;
    }

    const seen = seenLibsBySection.get(section.prefix)!;
    if (seen.has(entry.lib)) {
      continue;
    }
    seen.add(entry.lib);
    sectionBuckets.get(section.prefix)!.libraries.push(entry);
  }

  const libs: LibSection[] = SECTION_CONFIGS.map((config) => ({
    title: config.title,
    lib: config.lib,
    libraries: sectionBuckets.get(config.prefix)!.libraries,
  }));

  return { build, libs };
}
