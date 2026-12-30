import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface ListItemBadgesAndActionsProps {
  badges?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

/** Badges and action buttons share a line while they fit; otherwise the badges get a line of their own. */
export function ListItemBadgesAndActions({
  badges,
  actions,
  className,
}: Readonly<ListItemBadgesAndActionsProps>) {
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-x-1.5 gap-y-2', className)}>
      {badges && <div className="flex min-w-0 max-w-full items-center gap-1.5">{badges}</div>}
      {actions && <div className="ms-auto flex shrink-0 items-center gap-1.5">{actions}</div>}
    </div>
  );
}
