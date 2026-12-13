import libs from './libs.json' with { type: 'json' };

export interface LibOptionDefinition {
  name: string;
  type: 'bool' | 'int' | 'fixed' | 'string';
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

const defaultSettings: { libs: LibSection[] } = {
  libs: libs as LibSection[],
};

export default defaultSettings;
