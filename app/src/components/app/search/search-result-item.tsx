import { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import MusicalNoteIcon from '@heroicons/react/24/solid/MusicalNoteIcon';
import { ISongWithRole } from '@/types';
import { Badge } from '@/components/ui/badge';
import { OrgBadge } from '@/components/shared/org-badge';
import { TagBadgeList } from '@/components/shared/tag-badge-list';
import { formatSongMeta } from '@/lib/songs';

export type SearchResultItemProps = {
  getActions?: (item: ISongWithRole) => ReactNode;
  /** Shows only the title line, without tags, key, BPM and notes. */
  compact?: boolean;
};

const MAX_LISTED_TAGS = 3;

function SongSummaryLine({ item }: Readonly<{ item: ISongWithRole }>) {
  const { t } = useTranslation('songs');
  const songMeta = formatSongMeta(item, t);

  return (
    <div className="flex h-5 min-w-0 items-center gap-2 text-xs text-muted-foreground">
      <TagBadgeList tags={item.tags ?? []} max={MAX_LISTED_TAGS} className="shrink-0" />
      {songMeta && <span className="shrink-0">{songMeta}</span>}
      {songMeta && item.notes && <span aria-hidden="true">·</span>}
      {item.notes && (
        <span className="min-w-0 truncate" title={item.notes}>
          {item.notes}
        </span>
      )}
    </div>
  );
}

export function SearchResultItem({
  item,
  getActions,
  compact = false,
}: Readonly<
  SearchResultItemProps & {
    item: ISongWithRole;
  }
>) {
  const { t } = useTranslation('songs');
  const hasChords =
    item.hasChords ??
    item.blocks?.some((block) => block.lines?.some((line) => line.type === 'chords')) ??
    false;
  const fullTitle = item.artist ? `${item.title} · ${item.artist}` : item.title;

  return (
    <li className="flex flex-col gap-1 rounded-md border bg-card px-3 py-2 text-card-foreground shadow-sm">
      <div className="flex flex-col items-stretch gap-1 sm:flex-row sm:items-center sm:gap-2">
        <div className="min-w-0 flex-1 truncate" title={fullTitle}>
          <span className="font-semibold">{item.title}</span>
          {item.artist && <span className="text-muted-foreground"> · {item.artist}</span>}
        </div>
        <div className="flex shrink-0 items-center justify-end gap-1.5">
          <OrgBadge organization={item.organization} className="me-1" />
          <Badge
            className="me-1 p-1"
            variant={hasChords ? 'color-4' : 'outline'}
            title={hasChords ? t('chords.available') : t('chords.notAvailable')}
          >
            <MusicalNoteIcon className="size-2" />
          </Badge>
          {getActions?.(item)}
        </div>
      </div>
      {!compact && <SongSummaryLine item={item} />}
    </li>
  );
}
