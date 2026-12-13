import type { LibOptionType } from '../defaultSettings/index.js';

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const POINT_VALUE_RE = /^-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?$/;
const LINK_VALUE_RE = /^[^,\r\n]+,-?\d+$/;

export function escapeGalaxyString(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r/g, '')
    .replace(/\n/g, '\\n');
}

export function validateLibOptionValue(
  type: LibOptionType,
  value: boolean | number | string,
): string | null {
  switch (type) {
    case 'bool':
      return typeof value === 'boolean' ? null : 'must be a boolean';
    case 'int':
      return typeof value === 'number' && Number.isInteger(value) ? null : 'must be an integer';
    case 'fixed':
      return typeof value === 'number' && Number.isFinite(value) ? null : 'must be a finite number';
    case 'string':
    case 'text':
      return typeof value === 'string' ? null : 'must be a string';
    case 'color':
      return typeof value === 'string' && HEX_COLOR_RE.test(value)
        ? null
        : 'must be a 6-digit hex color (#rrggbb)';
    case 'point':
      return typeof value === 'string' && (value === '' || POINT_VALUE_RE.test(value))
        ? null
        : 'must be empty or "x,y" numeric coordinates';
    case 'abilcmd':
      return typeof value === 'string' && (value === '' || LINK_VALUE_RE.test(value))
        ? null
        : 'must be empty or "ability,index"';
    case 'soundlink':
      return typeof value === 'string' && (value === '' || LINK_VALUE_RE.test(value))
        ? null
        : 'must be empty or "soundId,index"';
  }
}

function splitLastComma(value: string): [string, string] {
  const idx = value.lastIndexOf(',');
  return [value.slice(0, idx), value.slice(idx + 1)];
}

export function formatGalaxyOptionValue(
  type: LibOptionType,
  value: boolean | number | string,
): string {
  switch (type) {
    case 'bool':
    case 'int':
    case 'fixed':
      return String(value);

    case 'string':
      return `"${escapeGalaxyString(String(value))}"`;

    case 'text':
      return `StringToText("${escapeGalaxyString(String(value))}")`;

    case 'color': {
      const hex = String(value);
      const r = Number.parseInt(hex.slice(1, 3), 16);
      const g = Number.parseInt(hex.slice(3, 5), 16);
      const b = Number.parseInt(hex.slice(5, 7), 16);
      const toPct = (byte: number) => Number(((byte / 255) * 100).toFixed(2));
      return `Color(${toPct(r)}, ${toPct(g)}, ${toPct(b)})`;
    }

    case 'point': {
      const raw = String(value);
      if (raw === '') return 'null';
      const [x, y] = raw.split(',');
      return `Point(${x}, ${y})`;
    }

    case 'abilcmd': {
      const raw = String(value);
      if (raw === '') return 'null';
      const [ability, index] = splitLastComma(raw);
      return `AbilityCommand("${escapeGalaxyString(ability)}", ${index})`;
    }

    case 'soundlink': {
      const raw = String(value);
      if (raw === '') return 'null';
      const [soundId, index] = splitLastComma(raw);
      return `SoundLink("${escapeGalaxyString(soundId)}", ${index})`;
    }
  }
}
