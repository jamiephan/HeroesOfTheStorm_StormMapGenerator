import type { StoredFile } from '../contexts/GlobalContext';

const localStorageFilesName = (type: string): string => `files_${type.toLocaleLowerCase()}`;

const localStorageFilesSaver = (type: string, content: StoredFile[] | string | undefined): void => {
  let contentString = '';
  switch (typeof content) {
    case 'object':
      contentString = JSON.stringify(content);
      break;
    case 'undefined':
      contentString = '';
      break;
    case 'string':
      contentString = content;
      break;
    default:
      contentString = String(content);
      break;
  }

  window.localStorage.setItem(localStorageFilesName(type), contentString);
};

const localStorageFilesResetter = (type: string): void => localStorageFilesSaver(type, []);

const localStorageFilesParser = (type: string): StoredFile[] => {
  const normalizedType = type.toLowerCase();
  const raw = localStorage.getItem(localStorageFilesName(normalizedType));
  if (!raw) {
    localStorageFilesResetter(normalizedType);
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      localStorageFilesResetter(normalizedType);
      return [];
    }

    for (const file of parsed) {
      if (
        typeof file !== 'object' ||
        file === null ||
        typeof (file as StoredFile).name !== 'string' ||
        (file as StoredFile).name === '' ||
        !(file as StoredFile).name.toLocaleLowerCase().endsWith(`.${normalizedType}`) ||
        typeof (file as StoredFile).content !== 'string'
      ) {
        localStorageFilesResetter(normalizedType);
        return [];
      }
    }

    const files = parsed as StoredFile[];
    if (new Set(files.map((x) => x.name.toLowerCase())).size !== files.length) {
      localStorageFilesResetter(normalizedType);
      return [];
    }

    return files;
  } catch {
    localStorageFilesResetter(normalizedType);
    return [];
  }
};

const localStorageKeyName = (type: string): string => `key_${type.toLocaleLowerCase()}`;
const localStorageKeySaver = (type: string, content: string): void =>
  window.localStorage.setItem(localStorageKeyName(type), content.toString());
const localStorageKeyResetter = (type: string): void => localStorageKeySaver(type, '');
const localStorageKeyParser = (type: string): string | null => {
  const normalizedType = type.toLowerCase();
  try {
    return localStorage.getItem(localStorageKeyName(normalizedType));
  } catch {
    localStorageKeyResetter(normalizedType);
    return '';
  }
};

const localStorageBoolName = (type: string): string => `bool_${type.toLocaleLowerCase()}`;
const localStorageBoolSaver = (type: string, content: boolean): void =>
  window.localStorage.setItem(localStorageBoolName(type), content ? '1' : '0');
const localStorageBoolResetter = (type: string): void => localStorageBoolSaver(type, false);
const localStorageBoolParser = (type: string): boolean => {
  const normalizedType = type.toLowerCase();
  try {
    return Boolean(
      Number.parseInt(localStorage.getItem(localStorageBoolName(normalizedType)) ?? '0', 10),
    );
  } catch {
    localStorageBoolResetter(normalizedType);
    return false;
  }
};

const localStorageArrayName = (type: string): string => `array_${type.toLocaleLowerCase()}`;
const localStorageArraySaver = (type: string, content: string[]): void =>
  window.localStorage.setItem(localStorageArrayName(type), JSON.stringify(content));
const localStorageArrayResetter = (type: string): void => localStorageArraySaver(type, []);
const localStorageArrayParser = (type: string): string[] | false => {
  const normalizedType = type.toLowerCase();
  try {
    const raw = localStorage.getItem(localStorageArrayName(normalizedType));
    if (!raw) {
      localStorageArrayResetter(normalizedType);
      return [];
    }
    const result: unknown = JSON.parse(raw);
    if (Array.isArray(result)) {
      return result as string[];
    }
    localStorageArrayResetter(normalizedType);
    return [];
  } catch {
    localStorageArrayResetter(normalizedType);
    return false;
  }
};

export const LSFiles = {
  Name: localStorageFilesName,
  Get: localStorageFilesParser,
  Save: localStorageFilesSaver,
  Reset: localStorageFilesResetter,
};

export const LSKey = {
  Name: localStorageKeyName,
  Get: localStorageKeyParser,
  Save: localStorageKeySaver,
  Reset: localStorageKeyResetter,
};

export const LSBool = {
  Name: localStorageBoolName,
  Get: localStorageBoolParser,
  Save: localStorageBoolSaver,
  Reset: localStorageBoolResetter,
};

export const LSArray = {
  Name: localStorageArrayName,
  Get: localStorageArrayParser,
  Save: localStorageArraySaver,
  Reset: localStorageArrayResetter,
};
