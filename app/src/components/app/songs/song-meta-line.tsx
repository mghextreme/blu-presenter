import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import PlayIcon from '@heroicons/react/24/solid/PlayIcon';
import StopIcon from '@heroicons/react/24/solid/StopIcon';
import { ISong } from '@/types';
import { Button } from '@/components/ui/button';
import { formatSongMeta } from '@/lib/songs';
import { Metronome } from './metronome';

interface SongMetaLineProps {
  song: Pick<ISong, 'bpm' | 'musicalKey'>;
}

export function SongMetaLine({ song }: Readonly<SongMetaLineProps>) {
  const { t } = useTranslation('songs');
  const [metronomeOn, setMetronomeOn] = useState(false);

  const songMeta = formatSongMeta(song, t);
  if (!songMeta) {
    return null;
  }

  const metronomeLabel = metronomeOn ? t('meta.metronomeStop') : t('meta.metronomeStart');

  return (
    <div className="flex items-center gap-2 mb-2">
      <p className="text-sm opacity-70">{songMeta}</p>
      {!!song.bpm && (
        <>
          <Button
            type="button"
            variant="outline"
            size="xs"
            title={metronomeLabel}
            aria-label={metronomeLabel}
            aria-pressed={metronomeOn}
            onClick={() => setMetronomeOn((current) => !current)}
          >
            {metronomeOn ? <StopIcon className="size-3" /> : <PlayIcon className="size-3" />}
          </Button>
          {metronomeOn && <Metronome bpm={song.bpm} />}
        </>
      )}
    </div>
  );
}
