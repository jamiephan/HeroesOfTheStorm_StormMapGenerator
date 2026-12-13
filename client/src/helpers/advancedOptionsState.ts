import type { LibOptionDefinition, LibOptionType, LibSection } from '../hooks/useApi';

export const ALL_LIB_OPTION_TYPES: readonly LibOptionType[] = [
  'bool',
  'int',
  'fixed',
  'string',
  'text',
  'color',
  'point',
  'abilcmd',
  'soundlink',
];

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

export interface LibraryListItem {
  key: string;
  sectionTitle: string;
  sectionLib: string;
  title: string;
  lib: string;
  optionCount: number;
}

export interface AdvancedOptionsFilter {
  query: string;
  selectedTypes: ReadonlySet<LibOptionType>;
  selectedLibraries: ReadonlySet<string>;
}

export function getLibraryKey(sectionLib: string, lib: string): string {
  return `${sectionLib}::${lib}`;
}

export function getAllLibraries(sections: readonly LibSection[]): LibraryListItem[] {
  const items: LibraryListItem[] = [];
  for (const section of sections) {
    for (const lib of section.libraries) {
      items.push({
        key: getLibraryKey(section.lib, lib.lib),
        sectionTitle: section.title,
        sectionLib: section.lib,
        title: lib.title,
        lib: lib.lib,
        optionCount: lib.options.length,
      });
    }
  }
  return items;
}

export function filterLibraryList(
  libraries: readonly LibraryListItem[],
  query: string,
): LibraryListItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...libraries];
  return libraries.filter(
    (item) =>
      item.title.toLowerCase().includes(q) ||
      item.lib.toLowerCase().includes(q) ||
      item.sectionTitle.toLowerCase().includes(q),
  );
}

export function filterLibSections(
  sections: readonly LibSection[],
  filter: AdvancedOptionsFilter,
): LibSection[] {
  const q = filter.query.trim().toLowerCase();
  const hasTypeFilter = filter.selectedTypes.size > 0;
  const hasLibFilter = filter.selectedLibraries.size > 0;

  if (!q && !hasTypeFilter && !hasLibFilter) {
    return [...sections];
  }

  const result: LibSection[] = [];
  for (const section of sections) {
    const filteredLibraries = [];
    for (const lib of section.libraries) {
      const libKey = getLibraryKey(section.lib, lib.lib);
      if (hasLibFilter && !filter.selectedLibraries.has(libKey)) {
        continue;
      }

      const libMatchesQuery =
        q !== '' && (lib.title.toLowerCase().includes(q) || lib.lib.toLowerCase().includes(q));

      const filteredOptions = lib.options.filter((option) => {
        if (hasTypeFilter && !filter.selectedTypes.has(option.type)) {
          return false;
        }
        if (q && !libMatchesQuery && !option.name.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      });

      if (filteredOptions.length > 0) {
        filteredLibraries.push({
          ...lib,
          options: filteredOptions,
        });
      }
    }

    if (filteredLibraries.length > 0) {
      result.push({
        ...section,
        libraries: filteredLibraries,
      });
    }
  }

  return result;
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
