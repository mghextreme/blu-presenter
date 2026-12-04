import { ReactNode } from 'react';
import { ISong } from '@/types';
import { Toggle } from '@/components/ui/toggle';
import { formatSongMeta, renderSongPartLines } from '@/lib/songs';
import { cn } from '@/lib/utils';
import { ReferencePlayer } from '@/components/app/songs/reference-player';
import { PageContent } from '@/components/shared/page-content';
import { useTranslation } from 'react-i18next';
import { useSongViewConfig } from '@/hooks/useSongViewConfig';

interface SongViewerProps {
  song: ISong;
  showReferences?: boolean;
  children?: ReactNode;
}

export function SongViewer({ song, showReferences = true, children }: Readonly<SongViewerProps>) {
  const { t } = useTranslation('songs');

  const { viewMode, toggleViewMode } = useSongViewConfig();

  const songMeta = formatSongMeta(song, t);

  const hasChords = song.blocks?.some((block) =>
    block.lines?.some((line) => line.type === 'chords'),
  );

  return (
    <PageContent>
      <h1 className="text-3xl mb-2">{song.title}</h1>
      <h2 className="text-lg mb-2 opacity-50">{song.artist}</h2>
      {children}
      {showReferences && song.references && song.references.length > 0 && (
        <ReferencePlayer references={song.references} />
      )}
      {hasChords && (
        <Toggle
          variant="outline"
          pressed={viewMode === 'chords'}
          onPressedChange={toggleViewMode}
          className="mb-3 mt-3"
        >
          {t('input.viewChords')}
        </Toggle>
      )}
      {songMeta && viewMode === 'chords' && <p className="text-sm mb-2 opacity-70">{songMeta}</p>}
      <div className={cn('max-w-lg space-y-3', viewMode === 'chords' && 'font-source-code-pro')}>
        {song.blocks?.map((block, ix) => (
          <div
            key={`block-${ix}`}
            className="border-s-1 ps-[.75em] py-[.2em] min-h-[.75em] whitespace-pre"
          >
            {renderSongPartLines(block.lines, {
              includeTypes:
                hasChords && viewMode === 'chords' ? ['lyrics', 'chords', 'comments'] : ['lyrics'],
              chordsClassName: 'font-bold text-primary',
              commentsClassName: 'italic text-green-600 dark:text-green-600',
            })}
          </div>
        ))}
      </div>
    </PageContent>
  );
}
