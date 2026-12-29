import { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useAppHeaderSlot } from '@/hooks/useAppHeaderSlot';

interface AppHeaderPortalProps {
  children: ReactNode;
  /** Rendered instead when the page is outside the app layout and has no header slot. */
  fallback: ReactNode;
}

export function AppHeaderPortal({ children, fallback }: Readonly<AppHeaderPortalProps>) {
  const slot = useAppHeaderSlot();

  if (!slot) {
    return fallback;
  }

  return slot.target ? createPortal(children, slot.target) : null;
}
