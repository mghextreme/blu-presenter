import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { TagBadge } from './tag-badge';

interface TagBadgeListProps {
  tags: string[];
  /** How many tags to show before collapsing the rest into a "+N" badge. */
  max: number;
  className?: string;
}

export function TagBadgeList({ tags, max, className }: Readonly<TagBadgeListProps>) {
  const { t } = useTranslation('songs');

  if (tags.length === 0) {
    return null;
  }

  const shown = tags.slice(0, max);
  const hidden = tags.slice(max);

  return (
    <div className={cn('flex flex-row flex-nowrap gap-1 min-w-0 overflow-hidden', className)}>
      {shown.map((tag) => (
        <TagBadge key={tag} tag={tag} className="min-w-0" />
      ))}
      {hidden.length > 0 && (
        <Badge variant="outline" title={hidden.join(', ')}>
          {t('meta.moreTags', { count: hidden.length })}
        </Badge>
      )}
    </div>
  );
}
