import { createContext } from 'react';

export type AppHeaderSlotState = {
  /** Element in the app header that pages render their toolbar into; null until it mounts. */
  target: HTMLElement | null;
  setTarget: (target: HTMLElement | null) => void;
};

/** Null outside the app layout (e.g. shared pages), where toolbars render inline instead. */
export const AppHeaderSlotContext = createContext<AppHeaderSlotState | null>(null);
