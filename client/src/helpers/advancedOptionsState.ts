import type { LibOptionDefinition } from '../hooks/useApi';

export type OptionValue = boolean | number | string;
export type OptionOverrides = Record<string, OptionValue>;

export interface ChangedLibOption {
  name: string;
  value: OptionValue;
}

export interface ChangedLibOptionDetail extends ChangedLibOption {
  type: LibOptionDefinition['type'];
  default: OptionValue;
}

export function applyOptionOverride(
  overrides: OptionOverrides,
  option: LibOptionDefinition,
  nextValue: OptionValue,
): OptionOverrides {
  if (nextValue === option.default) {
    if (!(option.name in overrides)) return overrides;
    const { [option.name]: _, ...rest } = overrides;
    return rest;
  }
  if (overrides[option.name] === nextValue) {
    return overrides;
  }
  return {
    ...overrides,
    [option.name]: nextValue,
  };
}

export function removeOptionOverrides(
  overrides: OptionOverrides,
  optionNames: readonly string[],
): OptionOverrides {
  let changed = false;
  const next: OptionOverrides = { ...overrides };
  for (const name of optionNames) {
    if (name in next) {
      delete next[name];
      changed = true;
    }
  }
  return changed ? next : overrides;
}

export function buildChangedOptions(
  overrides: OptionOverrides,
  optionIndex: ReadonlyMap<string, LibOptionDefinition>,
): ChangedLibOptionDetail[] {
  const result: ChangedLibOptionDetail[] = [];
  for (const [name, value] of Object.entries(overrides)) {
    const def = optionIndex.get(name);
    if (!def || def.default === value) continue;
    result.push({
      name,
      type: def.type,
      default: def.default,
      value,
    });
  }
  return result;
}
