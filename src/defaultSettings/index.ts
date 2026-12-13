import libsData from './libs.json' with { type: 'json' };

export type LibOptionType =
  | 'bool'
  | 'int'
  | 'fixed'
  | 'string'
  | 'text'
  | 'color'
  | 'point'
  | 'abilcmd'
  | 'soundlink';

export interface LibOptionDefinition {
  name: string;
  type: LibOptionType;
  default: boolean | number | string;
}

export interface LibEntry {
  title: string;
  lib: string;
  options: LibOptionDefinition[];
}

export interface LibSection {
  title: string;
  lib: string;
  libraries: LibEntry[];
}

export interface LibsFile {
  build: string;
  libs: LibSection[];
}

const parsedLibsData = libsData as LibsFile;

const libOptionByName = new Map<string, LibOptionDefinition>();
for (const section of parsedLibsData.libs) {
  for (const lib of section.libraries) {
    for (const option of lib.options) {
      if (!libOptionByName.has(option.name)) {
        libOptionByName.set(option.name, option);
      }
    }
  }
}

export function getLibOptionByName(name: string): LibOptionDefinition | undefined {
  return libOptionByName.get(name);
}

const defaultSettings: { build: string; libs: LibSection[] } = {
  build: parsedLibsData.build,
  libs: parsedLibsData.libs,
};

export default defaultSettings;
