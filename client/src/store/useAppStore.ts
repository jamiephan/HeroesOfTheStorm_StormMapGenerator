import type { ReactNode } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { GameStringLocale, GameStringsByLocale } from '../helpers/gameStrings';

export type DialogType = 'ALERT' | 'CONFIRM' | 'PROMPT';

export type TabKey =
  | 'general'
  | 'additionalmods'
  | 'gamestrings'
  | 'xmlfile'
  | 'advancedoptions';

export interface DialogState {
  show: boolean;
  message: ReactNode;
  title: string;
  dialogType: DialogType;
  onClose: (result?: boolean | string) => void;
}

export interface StoredFile {
  name: string;
  content: string;
}

type StateUpdater<T> = T | ((prev: T) => T);

const defaultDialog: DialogState = {
  show: false,
  message: '',
  title: '',
  dialogType: 'ALERT',
  onClose: () => {},
};

const searchParams = new URLSearchParams(window.location.search);

export interface AppStoreState {
  // Persisted settings
  name: string;
  map: string;
  map20: string;
  ai: string;
  msg: string;
  isUsingTryMode20: boolean;
  isUsingAIComp: boolean;
  mods: string[];
  xmlFiles: StoredFile[];
  gameStrings: GameStringsByLocale;
  isShowingAdvancedOptionAlertBox: boolean;

  // Ephemeral UI state
  activeTab: TabKey;
  activeGameStringLocale: GameStringLocale;
  changedOptionsCount: number;
  installer: {
    isInstaller: boolean;
    mapName: string | null;
  };
  dialog: DialogState;

  // Actions
  setActiveTab: (tab: TabKey) => void;
  setActiveGameStringLocale: (locale: GameStringLocale) => void;
  setChangedOptionsCount: (count: number) => void;
  setName: (name: string) => void;
  setMap: (map: StateUpdater<string>) => void;
  setMap20: (map20: StateUpdater<string>) => void;
  setAi: (ai: StateUpdater<string>) => void;
  setMsg: (msg: string) => void;
  setIsUsingTryMode20: (value: boolean) => void;
  setIsUsingAIComp: (value: boolean) => void;
  setMods: (mods: StateUpdater<string[]>) => void;
  setXmlFiles: (files: StateUpdater<StoredFile[]>) => void;
  setGameStringsForLocale: (locale: GameStringLocale, lines: string[]) => void;
  setIsShowingAdvancedOptionAlertBox: (show: boolean) => void;
  showDialog: (options: Partial<Omit<DialogState, 'show'>>) => void;
  closeDialog: () => void;
}

const applyUpdater = <T>(updater: StateUpdater<T>, prev: T): T =>
  typeof updater === 'function' ? (updater as (current: T) => T)(prev) : updater;

export const useAppStore = create<AppStoreState>()(
  persist(
    (set) => ({
      name: 'My Map',
      map: '',
      map20: '',
      ai: '',
      msg: '',
      isUsingTryMode20: false,
      isUsingAIComp: false,
      mods: [],
      xmlFiles: [],
      gameStrings: {},
      isShowingAdvancedOptionAlertBox: false,

      activeTab: 'general',
      activeGameStringLocale: 'enus',
      changedOptionsCount: 0,
      installer: {
        isInstaller: searchParams.get('type') === 'INSTALLER',
        mapName: searchParams.get('mapName'),
      },
      dialog: defaultDialog,

      setActiveTab: (activeTab) => set({ activeTab }),
      setActiveGameStringLocale: (activeGameStringLocale) => set({ activeGameStringLocale }),
      setChangedOptionsCount: (changedOptionsCount) => set({ changedOptionsCount }),
      setName: (name) => set({ name }),
      setMap: (map) => set((s) => ({ map: applyUpdater(map, s.map) })),
      setMap20: (map20) => set((s) => ({ map20: applyUpdater(map20, s.map20) })),
      setAi: (ai) => set((s) => ({ ai: applyUpdater(ai, s.ai) })),
      setMsg: (msg) => set({ msg }),
      setIsUsingTryMode20: (isUsingTryMode20) => set({ isUsingTryMode20 }),
      setIsUsingAIComp: (isUsingAIComp) => set({ isUsingAIComp }),
      setMods: (mods) => set((s) => ({ mods: applyUpdater(mods, s.mods) })),
      setXmlFiles: (xmlFiles) => set((s) => ({ xmlFiles: applyUpdater(xmlFiles, s.xmlFiles) })),
      setGameStringsForLocale: (locale, lines) =>
        set((s) => {
          const next = { ...s.gameStrings };
          if (lines.some((line) => line.trim().length > 0)) {
            next[locale] = lines;
          } else {
            delete next[locale];
          }
          return { gameStrings: next };
        }),
      setIsShowingAdvancedOptionAlertBox: (isShowingAdvancedOptionAlertBox) =>
        set({ isShowingAdvancedOptionAlertBox }),

      showDialog: (options) =>
        set({
          dialog: {
            show: true,
            message: options.message ?? defaultDialog.message,
            title: options.title ?? defaultDialog.title,
            dialogType: options.dialogType ?? defaultDialog.dialogType,
            onClose: options.onClose ?? defaultDialog.onClose,
          },
        }),
      closeDialog: () => set({ dialog: defaultDialog }),
    }),
    {
      name: 'storm-map-generator-settings',
      partialize: (state) => ({
        name: state.name,
        map: state.map,
        map20: state.map20,
        ai: state.ai,
        msg: state.msg,
        isUsingTryMode20: state.isUsingTryMode20,
        isUsingAIComp: state.isUsingAIComp,
        mods: state.mods,
        xmlFiles: state.xmlFiles,
        gameStrings: state.gameStrings,
        isShowingAdvancedOptionAlertBox: state.isShowingAdvancedOptionAlertBox,
      }),
      merge: (persistedState, currentState) => {
        const persisted = (persistedState ?? {}) as Partial<AppStoreState> & {
          gameString?: unknown;
        };
        const merged: AppStoreState = {
          ...currentState,
          ...persisted,
        };
        if (
          !persisted.gameStrings &&
          Array.isArray(persisted.gameString) &&
          persisted.gameString.some((line) => typeof line === 'string' && line.trim().length > 0)
        ) {
          merged.gameStrings = {
            enus: persisted.gameString.filter((line): line is string => typeof line === 'string'),
          };
        }
        return merged;
      },
    },
  ),
);
