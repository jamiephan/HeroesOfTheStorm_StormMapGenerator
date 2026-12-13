import React, { type Dispatch, type ReactNode } from 'react';

export type DialogType = 'ALERT' | 'CONFIRM' | 'PROMPT';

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

export interface MapSettings {
  name?: string;
  map?: string;
  ai?: string;
  msg?: string;
  trymode20?: boolean;
  mods?: string[];
  xmlFiles?: StoredFile[];
  gameString?: string[];
}

export interface GlobalState {
  dialog: DialogState;
  installer: {
    isInstaller: boolean;
    mapName: string | null;
  };
  settings: MapSettings;
  IsLoadingMaps: boolean;
  IsLoadingMods: boolean;
}

export type GlobalAction =
  | { type: 'APPEND_SETTINGS'; settings: Partial<MapSettings> }
  | { type: 'SET_IS_LOADING_MAPS'; loading: boolean }
  | { type: 'SET_IS_LOADING_MODS'; loading: boolean }
  | {
      type: 'SHOW_DIALOG';
      message?: ReactNode;
      title?: string;
      dialogType?: DialogType;
      onClose?: (result?: boolean | string) => void;
    }
  | { type: 'CLOSE_DIALOG' };

const defaultState: GlobalState = {
  dialog: {
    show: false,
    message: '',
    title: '',
    dialogType: 'ALERT',
    onClose: () => {},
  },
  installer: {
    isInstaller: new URLSearchParams(window.location.search).get('type') === 'INSTALLER',
    mapName: new URLSearchParams(window.location.search).get('mapName'),
  },
  settings: {},
  IsLoadingMaps: true,
  IsLoadingMods: true,
};

const GlobalReducer = (state: GlobalState, action: GlobalAction): GlobalState => {
  switch (action.type) {
    case 'APPEND_SETTINGS':
      return {
        ...state,
        settings: { ...state.settings, ...action.settings },
      };

    case 'SET_IS_LOADING_MAPS':
      return {
        ...state,
        IsLoadingMaps: action.loading,
      };

    case 'SET_IS_LOADING_MODS':
      return {
        ...state,
        IsLoadingMods: action.loading,
      };

    case 'SHOW_DIALOG':
      return {
        ...state,
        dialog: {
          show: true,
          message: action.message ?? defaultState.dialog.message,
          title: action.title ?? defaultState.dialog.title,
          dialogType: action.dialogType ?? defaultState.dialog.dialogType,
          onClose: action.onClose ?? defaultState.dialog.onClose,
        },
      };

    case 'CLOSE_DIALOG':
      return {
        ...state,
        dialog: defaultState.dialog,
      };

    default:
      return state;
  }
};

export interface GlobalContextValue {
  state: GlobalState;
  dispatch: Dispatch<GlobalAction>;
}

const context = React.createContext<GlobalContextValue>({
  state: defaultState,
  dispatch: () => {},
});

function GlobalContext({ children }: { children: ReactNode }) {
  const [state, dispatch] = React.useReducer(GlobalReducer, defaultState);

  return <context.Provider value={{ state, dispatch }}>{children}</context.Provider>;
}

export default context;
export const Provider = GlobalContext;
