import { createContext } from 'react';
import type { IBroadcastSession, IThemeOption } from '@/types';

export type BroadcastProviderState = {
  session?: IBroadcastSession;
  setSession: (session?: IBroadcastSession) => void;

  urlTheme?: IThemeOption;
  setUrlTheme: (theme?: IThemeOption) => void;
};

const initialState: BroadcastProviderState = {
  session: undefined,
  setSession: () => null,

  urlTheme: undefined,
  setUrlTheme: () => null,
};

export const BroadcastProviderContext = createContext<BroadcastProviderState>(initialState);
