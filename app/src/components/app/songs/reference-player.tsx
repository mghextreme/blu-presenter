import { useState, useEffect, useRef, useCallback, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { safeExternalUrl } from '@/lib/utils';
import { ISongReference } from '@/types';
import { SpotifyCode } from '@/components/app/songs/spotify-code';
import {
  DeezerWidgetTarget,
  getEmbedInfo,
  getReferenceType,
  resolveDeezerShareUrl,
} from '@/lib/songs';
import ArrowTopRightOnSquareIcon from '@heroicons/react/24/solid/ArrowTopRightOnSquareIcon';
import PlayIcon from '@heroicons/react/24/solid/PlayIcon';
import StopIcon from '@heroicons/react/24/solid/StopIcon';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

// Spotify iFrame API types
interface SpotifyIFrameAPI {
  createController(
    element: HTMLElement,
    options: { uri: string; width?: string | number; height?: string | number },
    callback: (controller: SpotifyEmbedController) => void,
  ): void;
}

interface SpotifyEmbedController {
  play(): void;
  pause(): void;
  resume(): void;
  togglePlay(): void;
  destroy(): void;
  addListener(event: string, callback: (e?: unknown) => void): void;
  removeListener(event: string, callback: (e?: unknown) => void): void;
}

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: SpotifyIFrameAPI) => void;
    SpotifyIframeApi?: SpotifyIFrameAPI;
  }
}

/**
 * Loads the Spotify iFrame API script and resolves with the API object.
 * Subsequent calls return the same promise (singleton).
 */
let spotifyApiPromise: Promise<SpotifyIFrameAPI> | null = null;

function loadSpotifyIFrameApi(): Promise<SpotifyIFrameAPI> {
  if (spotifyApiPromise) return spotifyApiPromise;

  spotifyApiPromise = new Promise<SpotifyIFrameAPI>((resolve) => {
    // If the API is already loaded (e.g. from a previous mount)
    if (window.SpotifyIframeApi) {
      resolve(window.SpotifyIframeApi);
      return;
    }

    // The API calls this global function when ready
    window.onSpotifyIframeApiReady = (api) => {
      window.SpotifyIframeApi = api;
      resolve(api);
    };

    const script = document.createElement('script');
    script.src = 'https://open.spotify.com/embed/iframe-api/v1';
    script.async = true;
    document.head.appendChild(script);
  });

  return spotifyApiPromise;
}

function SpotifyEmbed({ uri, height = 80 }: Readonly<{ uri: string; height?: number }>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<SpotifyEmbedController | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let destroyed = false;
    const playWhenReady = () => {
      if (!destroyed) {
        controllerRef.current?.play();
      }
    };

    void loadSpotifyIFrameApi().then((api) => {
      if (destroyed || !containerRef.current) return;

      api.createController(
        containerRef.current,
        {
          uri,
          width: '100%',
          height,
        },
        (controller) => {
          if (destroyed) {
            controller.destroy();
            return;
          }
          controllerRef.current = controller;
          controller.addListener('ready', playWhenReady);
        },
      );
    });

    return () => {
      destroyed = true;
      if (controllerRef.current) {
        controllerRef.current.removeListener('ready', playWhenReady);
        controllerRef.current.destroy();
        controllerRef.current = null;
      }
    };
  }, [uri, height]);

  return <div ref={containerRef} className="rounded-lg overflow-hidden" />;
}

function YouTubeEmbed({
  videoId,
  playlistId,
}: Readonly<{ videoId?: string; playlistId?: string }>) {
  const src = playlistId
    ? `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(playlistId)}&autoplay=1`
    : `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1`;

  return (
    <iframe
      src={src}
      title="YouTube reference player"
      width="100%"
      height={playlistId ? 315 : 200}
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
      loading="lazy"
      className="rounded-lg border-0"
      referrerPolicy="strict-origin-when-cross-origin"
    />
  );
}

const DEEZER_WIDGET_HEIGHT: Record<DeezerWidgetTarget['kind'], number> = {
  track: 80,
  playlist: 300,
};

function DeezerEmbed({
  target,
  shareUrl,
}: Readonly<{ target?: DeezerWidgetTarget; shareUrl?: string }>) {
  const { t } = useTranslation('songs');
  const [resolution, setResolution] = useState<{
    shareUrl: string;
    target: DeezerWidgetTarget | null;
  } | null>(null);
  const isShareUrlResolved = resolution !== null && resolution.shareUrl === shareUrl;
  const hasTarget = !!target;
  const loading = !hasTarget && !!shareUrl && !isShareUrlResolved;
  const resolvedTarget = target ?? (isShareUrlResolved ? resolution.target : null);

  useEffect(() => {
    if (hasTarget || !shareUrl) return;

    const controller = new AbortController();

    void resolveDeezerShareUrl(shareUrl, controller.signal).then((resolved) => {
      if (controller.signal.aborted) return;
      setResolution({ shareUrl, target: resolved });

      if (!resolved) {
        toast.error(t('references.embedFailed'));
      }
    });

    return () => {
      controller.abort();
    };
  }, [hasTarget, shareUrl, t]);

  if (loading) {
    return (
      <div className="h-20 flex items-center justify-center text-sm text-muted-foreground">
        {t('references.loading')}
      </div>
    );
  }

  if (!resolvedTarget) return null;

  return (
    <iframe
      src={`https://widget.deezer.com/widget/auto/${resolvedTarget.kind}/${resolvedTarget.id}`}
      title="Deezer reference player"
      width="100%"
      height={DEEZER_WIDGET_HEIGHT[resolvedTarget.kind]}
      allow="autoplay; clipboard-write; encrypted-media"
      loading="lazy"
      className="rounded-lg border-0"
    />
  );
}

function SoundCloudEmbed({ trackUrl }: Readonly<{ trackUrl: string }>) {
  const encodedUrl = encodeURIComponent(trackUrl);
  return (
    <iframe
      src={`https://w.soundcloud.com/player/?url=${encodedUrl}&auto_play=true&show_artwork=true&show_comments=false&visual=false`}
      title="SoundCloud reference player"
      width="100%"
      height={166}
      allow="autoplay"
      loading="lazy"
      className="rounded-lg border-0"
    />
  );
}

function AppleMusicEmbed({
  embedUrl,
  height = 175,
}: Readonly<{ embedUrl: string; height?: number }>) {
  return (
    <iframe
      src={embedUrl}
      title="Apple Music reference player"
      width="100%"
      height={height}
      allow="autoplay *; encrypted-media *; fullscreen *; clipboard-write"
      sandbox="allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation"
      loading="lazy"
      className="rounded-lg border-0"
    />
  );
}

function TidalEmbed({ trackId }: Readonly<{ trackId: string }>) {
  return (
    <iframe
      src={`https://embed.tidal.com/tracks/${trackId}?layout=gridify`}
      title="Tidal reference player"
      width="100%"
      height={150}
      allow="autoplay; encrypted-media"
      loading="lazy"
      className="rounded-lg border-0"
    />
  );
}

interface ReferencePlayerProps {
  references: ISongReference[];
  /** Extra row content for a reference, e.g. the sync state of an
   * auto-generated playlist. */
  renderRowActions?: (reference: ISongReference) => ReactNode;
  /** Additional rows rendered after the references (e.g. one per playlist
   * provider that can still be added). */
  children?: ReactNode;
}

export function ReferencePlayer({
  references,
  renderRowActions,
  children,
}: Readonly<ReferencePlayerProps>) {
  const { t } = useTranslation('songs');
  const [activePlayerIndex, setActivePlayerIndex] = useState<number | null>(null);

  const togglePlayer = useCallback((index: number) => {
    setActivePlayerIndex((prev) => (prev === index ? null : index));
  }, []);

  const activePlayerUrl =
    activePlayerIndex !== null ? (references[activePlayerIndex]?.url ?? null) : null;
  const embed = getEmbedInfo(activePlayerUrl);

  return (
    <div className="max-w-lg space-y-2 mt-3">
      <h3 className="font-medium text-sm">{t('input.references')}</h3>
      {references.map((reference, ix) => {
        const refType = getReferenceType(reference.url);
        const isPlayable = refType !== 'other';
        const isActive = activePlayerIndex === ix;
        const safeUrl = safeExternalUrl(reference.url);

        return (
          <div className="flex items-center gap-x-2" key={`references-${ix}`}>
            {safeUrl ? (
              <Button asChild variant="secondary" size="icon">
                <a href={safeUrl} target="_blank" rel="noopener noreferrer">
                  <ArrowTopRightOnSquareIcon className="size-4" />
                </a>
              </Button>
            ) : (
              <Button variant="secondary" size="icon" type="button" disabled>
                <ArrowTopRightOnSquareIcon className="size-4" />
              </Button>
            )}
            {isPlayable && (
              <Button
                variant={isActive ? 'default' : 'secondary'}
                size="icon"
                type="button"
                title={isActive ? t('references.stopPlaying') : t('references.play')}
                onClick={() => togglePlayer(ix)}
              >
                {isActive ? <StopIcon className="size-4" /> : <PlayIcon className="size-4" />}
              </Button>
            )}
            <div className="flex-1 text-sm text-muted-foreground truncate">
              {reference.name || reference.url}
            </div>
            {reference.url.includes('spotify.com') && (
              <SpotifyCode
                songUrl={reference.url}
                imgWidth={320}
                className="max-w-28"
                colorScheme="theme"
              />
            )}
            {renderRowActions?.(reference)}
          </div>
        );
      })}
      {children}
      {embed?.type === 'spotify' && (
        <div className="mt-3">
          <SpotifyEmbed key={embed.trackId} uri={`spotify:track:${embed.trackId}`} />
        </div>
      )}
      {embed?.type === 'spotify-playlist' && (
        <div className="mt-3">
          <SpotifyEmbed
            key={embed.playlistId}
            uri={`spotify:playlist:${embed.playlistId}`}
            height={352}
          />
        </div>
      )}
      {embed?.type === 'youtube' && (
        <div className="mt-3 rounded-lg overflow-hidden">
          <YouTubeEmbed key={embed.videoId} videoId={embed.videoId} />
        </div>
      )}
      {embed?.type === 'youtube-playlist' && (
        <div className="mt-3 rounded-lg overflow-hidden">
          <YouTubeEmbed key={embed.playlistId} playlistId={embed.playlistId} />
        </div>
      )}
      {embed?.type === 'deezer' && (
        <div className="mt-3 rounded-lg overflow-hidden">
          <DeezerEmbed
            key={activePlayerUrl!}
            target={embed.trackId ? { kind: 'track', id: embed.trackId } : undefined}
            shareUrl={embed.shareUrl}
          />
        </div>
      )}
      {embed?.type === 'deezer-playlist' && (
        <div className="mt-3 rounded-lg overflow-hidden">
          <DeezerEmbed key={embed.playlistId} target={{ kind: 'playlist', id: embed.playlistId }} />
        </div>
      )}
      {embed?.type === 'soundcloud' && (
        <div className="mt-3 rounded-lg overflow-hidden">
          <SoundCloudEmbed key={embed.trackUrl} trackUrl={embed.trackUrl} />
        </div>
      )}
      {embed?.type === 'apple-music' && (
        <div className="mt-3 rounded-lg overflow-hidden">
          <AppleMusicEmbed key={embed.embedUrl} embedUrl={embed.embedUrl} />
        </div>
      )}
      {embed?.type === 'apple-music-playlist' && (
        <div className="mt-3 rounded-lg overflow-hidden">
          <AppleMusicEmbed key={embed.embedUrl} embedUrl={embed.embedUrl} height={450} />
        </div>
      )}
      {embed?.type === 'tidal' && (
        <div className="mt-3 rounded-lg overflow-hidden">
          <TidalEmbed key={embed.trackId} trackId={embed.trackId} />
        </div>
      )}
    </div>
  );
}
