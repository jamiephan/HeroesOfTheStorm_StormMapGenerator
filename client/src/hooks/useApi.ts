import useSWR, { type SWRConfiguration } from 'swr';
import type { XMLTemplate } from '../helpers/BuildXMLTemplate';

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

const jsonFetcher = async <T>(url: string): Promise<T> => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status}`);
  }
  return (await response.json()) as T;
};

const staticSwrConfig: SWRConfiguration = {
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
};

export function useMapLists() {
  const maps = useSWR<string[]>('/api/list/maps', jsonFetcher, staticSwrConfig);
  const trymode20 = useSWR<string[]>('/api/list/trymode20', jsonFetcher, staticSwrConfig);
  const ai = useSWR<string[]>('/api/list/ai', jsonFetcher, staticSwrConfig);

  return {
    maps: maps.data ?? [],
    trymode20: trymode20.data ?? [],
    ai: ai.data ?? [],
    isLoading: maps.isLoading || trymode20.isLoading || ai.isLoading,
  };
}

export function useModList() {
  const mods = useSWR<string[]>('/api/list/mods', jsonFetcher, staticSwrConfig);
  return {
    mods: mods.data ?? [],
    isLoading: mods.isLoading,
  };
}

const textFetcher = async (url: string): Promise<string> => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status}`);
  }
  return response.text();
};

export function useDefaultLibs() {
  const libs = useSWR<LibSection[]>('/api/default/libs', jsonFetcher, staticSwrConfig);
  const build = useSWR<string>('/api/default/build', textFetcher, staticSwrConfig);
  return {
    libs: libs.data ?? [],
    build: build.data ?? '',
    isLoading: libs.isLoading,
  };
}

export function useTemplates(fileType: string) {
  const templates = useSWR<XMLTemplate[]>(
    `/api/templates/${fileType.toLowerCase()}`,
    jsonFetcher,
    staticSwrConfig,
  );
  return {
    templates: templates.data ?? [],
    isLoading: templates.isLoading,
  };
}
