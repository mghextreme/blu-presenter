import { useEffect, useRef } from 'react';
import { ISlideMediaContent } from '@/types';
import { useController } from '@/hooks/useController';
import { useWindow } from '@/hooks/useWindow';
import { useLocalMediaEntry } from '@/hooks/use-local-media-entry';

type LocalMediaContentProps = {
  content: ISlideMediaContent;
};

export function LocalMediaContent({ content }: Readonly<LocalMediaContentProps>) {
  const entry = useLocalMediaEntry(content.mediaKey);

  if (entry?.status !== 'ready' || !entry.url) return null;

  return content.kind === 'video' ? (
    <LocalVideo url={entry.url} />
  ) : (
    <img src={entry.url} alt="" className="w-full h-full object-contain" />
  );
}

function LocalVideo({ url }: Readonly<{ url: string }>) {
  const { mediaPlayback, firstWindowId, muteMedia } = useController((s) => ({
    mediaPlayback: s.mediaPlayback,
    firstWindowId: s.windows[0]?.id,
    muteMedia: s.muteMedia,
  }));
  const { windowId } = useWindow();

  // Several projector windows play the same video; only the first one is heard, to avoid echo.
  const isAudible = windowId !== undefined && windowId === firstWindowId;
  const isMuted = !isAudible || mediaPlayback.muted;

  const videoRef = useRef<HTMLVideoElement>(null);

  // Browsers may refuse to start a video with sound in a window nobody clicked. Muting it lets it
  // play; unmuting from the controller runs this again, so it retries with sound.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!mediaPlayback.playing) {
      video.pause();
      return;
    }
    video.play().catch((error: unknown) => {
      // The video lives in the projector window, so its errors come from that window's
      // DOMException class and `instanceof` would not match.
      const refused = (error as { name?: string } | null)?.name === 'NotAllowedError';
      if (refused && !video.muted) muteMedia();
    });
  }, [mediaPlayback.playing, url, isMuted, muteMedia]);

  useEffect(() => {
    if (videoRef.current && mediaPlayback.restartCount > 0) videoRef.current.currentTime = 0;
  }, [mediaPlayback.restartCount]);

  return (
    <video
      ref={videoRef}
      src={url}
      muted={isMuted}
      playsInline
      preload="auto"
      className="w-full h-full object-contain"
    />
  );
}
