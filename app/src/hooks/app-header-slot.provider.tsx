import { ReactNode, useMemo, useState } from 'react';
import { AppHeaderSlotContext } from './app-header-slot.context';

export function AppHeaderSlotProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const value = useMemo(() => ({ target, setTarget }), [target]);

  return <AppHeaderSlotContext.Provider value={value}>{children}</AppHeaderSlotContext.Provider>;
}
