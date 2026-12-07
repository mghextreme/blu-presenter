import { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { tagColor } from './badge-colors';

interface TagBadgeProps {
  tag: string;
  className?: string;
  children?: ReactNode;
}

export function TagBadge({ tag, className, children }: Readonly<TagBadgeProps>) {
  return (
    <Badge variant={tagColor(tag)} className={cn('max-w-32', className)} title={tag}>
      <span className="truncate">{tag}</span>
      {children}
    </Badge>
  );
}
