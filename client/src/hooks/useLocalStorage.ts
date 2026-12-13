import { type Dispatch, type SetStateAction, useState } from 'react';
import type { StoredFile } from '../contexts/GlobalContext';
import { LSArray, LSBool, LSFiles, LSKey } from '../helpers/localStorage';

type StorageKind = 'key' | 'file' | 'bool' | 'array';

const dataTypes = new Map<string, StorageKind>();

function useLocalStorage(
  key: string,
  defaultValue: string,
  type: 'key',
): [string, Dispatch<SetStateAction<string>>];
function useLocalStorage(
  key: string,
  defaultValue: StoredFile[],
  type: 'file',
): [StoredFile[], Dispatch<SetStateAction<StoredFile[]>>];
function useLocalStorage(
  key: string,
  defaultValue: boolean,
  type: 'bool',
): [boolean, Dispatch<SetStateAction<boolean>>];
function useLocalStorage(
  key: string,
  defaultValue: string[],
  type: 'array',
): [string[], Dispatch<SetStateAction<string[]>>];
function useLocalStorage<T>(
  key: string,
  defaultValue: T,
  type: StorageKind,
): [T, Dispatch<SetStateAction<T>>] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    dataTypes.set(key, type);

    if (type === 'key') {
      const value = LSKey.Get(key);
      if (value === '' || value === null) {
        LSKey.Save(key, defaultValue as string);
        return defaultValue;
      }
      return value as T;
    }

    if (type === 'file') {
      const value = LSFiles.Get(key);
      if (value.length === 0) {
        LSFiles.Save(key, defaultValue as StoredFile[]);
        return defaultValue;
      }
      return value as T;
    }

    if (type === 'bool') {
      const value = LSBool.Get(key);
      if (value === false) {
        LSBool.Save(key, defaultValue as boolean);
      }
      return LSBool.Get(key) as T;
    }

    const value = LSArray.Get(key);
    if (Array.isArray(value) && value.length > 0) {
      return value as T;
    }
    LSArray.Save(key, defaultValue as string[]);
    return defaultValue;
  });

  const setValue: Dispatch<SetStateAction<T>> = (value) => {
    setStoredValue((prev) => {
      const savingValue = value instanceof Function ? value(prev) : value;
      const storedType = dataTypes.get(key);
      if (storedType === 'key') {
        LSKey.Save(key, savingValue as string);
      } else if (storedType === 'file') {
        LSFiles.Save(key, savingValue as StoredFile[]);
      } else if (storedType === 'bool') {
        LSBool.Save(key, savingValue as boolean);
      } else if (storedType === 'array') {
        LSArray.Save(key, savingValue as string[]);
      }
      return savingValue;
    });
  };

  return [storedValue, setValue];
}

export default useLocalStorage;
