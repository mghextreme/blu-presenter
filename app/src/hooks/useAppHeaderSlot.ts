import { useContext } from 'react';
import { AppHeaderSlotContext } from './app-header-slot.context';

export const useAppHeaderSlot = () => {
  return useContext(AppHeaderSlotContext);
};
