import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { useController } from '@/hooks/useController';
import { slideHasVideo } from '@/lib/local-media/slide-has-video';
import { cn } from '@/lib/utils';
import PlayIcon from '@heroicons/react/24/solid/PlayIcon';
import PauseIcon from '@heroicons/react/24/solid/PauseIcon';
import ArrowPathIcon from '@heroicons/react/24/solid/ArrowPathIcon';
import SpeakerWaveIcon from '@heroicons/react/24/solid/SpeakerWaveIcon';
import SpeakerXMarkIcon from '@heroicons/react/24/solid/SpeakerXMarkIcon';

type MediaControlsProps = {
  className?: string;
};

export function MediaControls({ className }: Readonly<MediaControlsProps>) {
  const { t } = useTranslation('controller');

  const { showsVideo, mediaPlayback, toggleMediaPlaying, toggleMediaMuted, restartMedia } =
    useController((s) => ({
      showsVideo: s.overrideSlide === undefined && slideHasVideo(s.selectedSlide),
      mediaPlayback: s.mediaPlayback,
      toggleMediaPlaying: s.toggleMediaPlaying,
      toggleMediaMuted: s.toggleMediaMuted,
      restartMedia: s.restartMedia,
    }));

  if (!showsVideo) return null;

  return (
    <div id="media-controls" className={cn('px-3 pb-3 flex gap-2 flex-0', className)}>
      <Button
        onClick={restartMedia}
        title={t('controls.media.restart')}
        className="flex-1"
        type="button"
      >
        <ArrowPathIcon className="size-4" />
      </Button>
      <Button
        onClick={toggleMediaPlaying}
        title={mediaPlayback.playing ? t('controls.media.pause') : t('controls.media.play')}
        className="flex-1"
        type="button"
      >
        {mediaPlayback.playing ? <PauseIcon className="size-4" /> : <PlayIcon className="size-4" />}
      </Button>
      <Button
        onClick={toggleMediaMuted}
        title={mediaPlayback.muted ? t('controls.media.unmute') : t('controls.media.mute')}
        className="flex-1"
        type="button"
        variant={mediaPlayback.muted ? 'muted' : 'default'}
      >
        {mediaPlayback.muted ? (
          <SpeakerXMarkIcon className="size-4" />
        ) : (
          <SpeakerWaveIcon className="size-4" />
        )}
      </Button>
    </div>
  );
}
