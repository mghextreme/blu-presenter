import { ReactNode } from 'react';
import type { TFunction } from 'i18next';
import { INumberedSongPart, ISongPart, ISongPartLine, SongPartLineType } from '@/types';
import { cn } from './utils';
import { api } from './config';

// ─── JSX rendering ────────────────────────────────────────────────────────────

export const renderSongPartLines = (
  lines?: ISongPartLine[],
  options?: {
    includeTypes?: SongPartLineType[];
    lyricsClassName?: string;
    lyricsStyle?: React.CSSProperties;
    chordsClassName?: string;
    chordsStyle?: React.CSSProperties;
    commentsClassName?: string;
    commentsStyle?: React.CSSProperties;
    firstLineCompactMode?: boolean;
  },
): ReactNode => {
  if (!lines || lines.length === 0) {
    return null;
  }

  const filteredLines = options?.includeTypes
    ? lines.filter((line) => options.includeTypes!.includes(line.type))
    : lines;

  if (filteredLines.length === 0) {
    return null;
  }

  const resolvedLyricsClassName = cn(
    'lyrics',
    options?.lyricsClassName,
    options?.firstLineCompactMode && 'opacity-60 italic',
  );
  const resolvedChordsClassName = cn('chords', options?.chordsClassName);
  const resolvedCommentsClassName = cn('comments', options?.commentsClassName);

  if (options?.firstLineCompactMode) {
    const firstLyricsLine = filteredLines.find((line) => line.type === 'lyrics');
    if (firstLyricsLine) {
      return (
        <p key="lyrics-firstLine" className={resolvedLyricsClassName} style={options?.lyricsStyle}>
          {firstLyricsLine.content}...
        </p>
      );
    }
    return null;
  }

  return (
    <>
      {filteredLines.map((line, ix) => {
        const content = line.content.trimEnd();
        if (content.length === 0) {
          return null;
        }

        switch (line.type) {
          case 'chords':
            return (
              <p
                key={`chords-${ix}`}
                className={resolvedChordsClassName}
                style={options?.chordsStyle}
              >
                {content}
              </p>
            );
          case 'comments':
            return (
              <p
                key={`comments-${ix}`}
                className={resolvedCommentsClassName}
                style={options?.commentsStyle}
              >
                {content}
              </p>
            );
          case 'lyrics':
          default:
            return (
              <p
                key={`lyrics-${ix}`}
                className={resolvedLyricsClassName}
                style={options?.lyricsStyle}
              >
                {content}
              </p>
            );
        }
      })}
    </>
  );
};

// ─── Song metadata ────────────────────────────────────────────────────────────

/** The "Key: G · 72 BPM" line shown before the lyrics, or null when the song has neither. */
export function formatSongMeta(
  song: { bpm?: number | null; musicalKey?: string | null },
  t: TFunction<'songs'>,
): string | null {
  const parts: string[] = [];
  if (song.musicalKey) {
    parts.push(t('meta.key', { key: song.musicalKey }));
  }
  if (song.bpm) {
    parts.push(t('meta.bpm', { bpm: song.bpm }));
  }
  return parts.length > 0 ? parts.join(' · ') : null;
}

// ─── Chord detection ──────────────────────────────────────────────────────────

// Roots are uppercase only, so Portuguese words like "e", "a" and "em" are not chords.
const NOTE_PATTERN = '[A-G](?:##?|bb?)?';
const CHORD_SUFFIX_PATTERN = String.raw`(?:maj|min|dim|aum|aug|sus|add|[mM°º+\-ø]|\d+|[#b]\d+|\/\d+|\([^()\s]*\))*`;
const CHORD_PATTERN = String.raw`(?:${NOTE_PATTERN}${CHORD_SUFFIX_PATTERN}(?:[\/\\]${NOTE_PATTERN})?|N\.?C\.?)`;

const CHORD_TOKEN_RE = new RegExp(String.raw`^[(\[]*${CHORD_PATTERN}[)\]]*$`);
const CHORD_IN_LINE_RE = new RegExp(
  String.raw`(?<=^|[\s(\[|])${CHORD_PATTERN}(?=[)\]|]*(?:\s|$))`,
  'g',
);
// Tokens such as "|", "-", "/:" or "( )" that decorate a chord line without being words
const SEPARATOR_TOKEN_RE = /^[|:/\\\-–—.%()[\]{}]+$/;
const REPEAT_TOKEN_RE = /^[(\[]?(?:[xX]\d+|\d+[xX])[)\]]?$/;
const LABEL_TOKEN_RE = /^[^\s:]+:$/;

function isIgnoredChordLineToken(token: string, index: number): boolean {
  return (
    SEPARATOR_TOKEN_RE.test(token) ||
    REPEAT_TOKEN_RE.test(token) ||
    (index === 0 && LABEL_TOKEN_RE.test(token))
  );
}

const getChordsData = (text: string) => {
  const words = text
    .trim()
    .split(/\s+/)
    .filter((token, index) => token !== '' && !isIgnoredChordLineToken(token, index));
  const chords = words.filter((word) => CHORD_TOKEN_RE.test(word));

  return {
    wordCount: words.length,
    chordCount: chords.length,
    chords,
    proportion: words.length > 0 ? chords.length / words.length : 0,
  };
};

// ─── Capitalize ───────────────────────────────────────────────────────────────

const capitalizeEachSentence = (text: string) => {
  return text.replace(/([\.\?!])\s*([A-Za-zÀ-ÖØ-öø-ÿ])/giu, (match, punctuation, letter) => {
    return punctuation + match.slice(1, -1) + letter.toUpperCase();
  });
};

const capitalizeEachLine = (text: string) => {
  return text.replace(/(\n)\s*([A-Za-zÀ-ÖØ-öø-ÿ])/giu, (match, newline, letter) => {
    return newline + match.slice(1, -1) + letter.toUpperCase();
  });
};

export const capitalizeText = (text: string) => {
  text = text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
  text = capitalizeEachLine(text);
  text = capitalizeEachSentence(text);
  return text;
};

// ─── Reference URL helpers ────────────────────────────────────────────────────

/** Checks if a hostname matches the given domain or is a subdomain of it. */
function isHostname(hostname: string, domain: string): boolean {
  const normalized = hostname.replace('www.', '');
  return normalized === domain || normalized.endsWith(`.${domain}`);
}

export type ReferenceType =
  | 'spotify'
  | 'spotify-playlist'
  | 'youtube'
  | 'youtube-playlist'
  | 'deezer'
  | 'deezer-playlist'
  | 'soundcloud'
  | 'apple-music'
  | 'apple-music-playlist'
  | 'tidal'
  | 'other';

export function getSpotifyTrackId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!isHostname(parsed.hostname, 'spotify.com')) return null;
    const match = /\/track\/([a-zA-Z0-9]+)/.exec(parsed.pathname);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export function getSpotifyPlaylistId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!isHostname(parsed.hostname, 'spotify.com')) return null;
    const match = /\/playlist\/([a-zA-Z0-9]+)/.exec(parsed.pathname);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export function getYouTubeVideoId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname.replace('www.', '');

    if (hostname === 'youtube.com' || hostname === 'music.youtube.com') {
      return parsed.searchParams.get('v');
    }

    if (hostname === 'youtu.be') {
      const id = parsed.pathname.slice(1);
      return id.length > 0 ? id : null;
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Extracts a YouTube playlist id from a playlist URL. Watch URLs inside a
 * playlist (`watch?v=...&list=...`) are videos, not playlists.
 */
export function getYouTubePlaylistId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname.replace('www.', '');
    if (
      hostname !== 'youtube.com' &&
      hostname !== 'music.youtube.com' &&
      hostname !== 'm.youtube.com'
    ) {
      return null;
    }
    if (parsed.searchParams.has('v')) return null;
    const list = parsed.searchParams.get('list');
    return list && /^[\w-]+$/.test(list) ? list : null;
  } catch {
    return null;
  }
}

export function getDeezerTrackId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!isHostname(parsed.hostname, 'deezer.com')) return null;
    // Matches /track/{id} with optional locale prefix, e.g. /en/track/123 or /track/123
    const match = /\/track\/(\d+)/.exec(parsed.pathname);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export function getDeezerPlaylistId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!isHostname(parsed.hostname, 'deezer.com')) return null;
    const match = /\/playlist\/(\d+)/.exec(parsed.pathname);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

/** What a Deezer widget can play. */
export interface DeezerWidgetTarget {
  kind: 'track' | 'playlist';
  id: string;
}

function getDeezerWidgetTarget(url: string): DeezerWidgetTarget | null {
  const trackId = getDeezerTrackId(url);
  if (trackId) return { kind: 'track', id: trackId };
  const playlistId = getDeezerPlaylistId(url);
  if (playlistId) return { kind: 'playlist', id: playlistId };
  return null;
}

/**
 * Recognizes Deezer share/short links (link.deezer.com/s/...).
 * Returns the URL if it matches, or null.
 */
export function getDeezerShareUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname.replace('www.', '');
    if (hostname !== 'link.deezer.com') return null;
    // Short links have a path like /s/{code}
    if (!/^\/s\/.+/.exec(parsed.pathname)) return null;
    return url;
  } catch {
    return null;
  }
}

/**
 * Resolves a Deezer share/short link to the track or playlist it points to by calling the API's
 * resolve-redirect endpoint (needed because link.deezer.com blocks CORS).
 */
export async function resolveDeezerShareUrl(
  url: string,
  signal?: AbortSignal,
): Promise<DeezerWidgetTarget | null> {
  try {
    const timeoutMs = 20_000;
    const abortController = new AbortController();

    // Combine the caller's signal (if any) with a timeout signal
    const timeoutId = setTimeout(() => abortController.abort(), timeoutMs);
    signal?.addEventListener('abort', () => abortController.abort(), { once: true });

    const response = await fetch(`${api.url}/resolve-redirect?url=${encodeURIComponent(url)}`, {
      signal: abortController.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) return null;

    const data = await response.json();
    const resolvedUrl: string | undefined = data?.url;
    if (!resolvedUrl) return null;

    return getDeezerWidgetTarget(resolvedUrl);
  } catch {
    return null;
  }
}

export function getSoundCloudUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname.replace('www.', '');
    if (hostname !== 'soundcloud.com') return null;
    // Must have at least /user/track (two path segments after the leading /)
    const segments = parsed.pathname.split('/').filter(Boolean);
    if (segments.length < 2) return null;
    return url;
  } catch {
    return null;
  }
}

export function getAppleMusicEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!isHostname(parsed.hostname, 'music.apple.com')) return null;
    // Must be an album (with optional ?i= for track) or song path
    if (!/\/(album|song)\//.exec(parsed.pathname)) return null;
    return toAppleMusicEmbedUrl(parsed);
  } catch {
    return null;
  }
}

/**
 * Embed URL of a public Apple Music playlist (ids start with `pl.`). Library
 * playlists (`/library/playlist/p.…`) are private to their owner and can't be
 * embedded.
 */
export function getAppleMusicPlaylistEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!isHostname(parsed.hostname, 'music.apple.com')) return null;
    if (!/\/playlist\/(?:[^/]+\/)?pl\.[\w.-]+\/?$/.exec(parsed.pathname)) return null;
    return toAppleMusicEmbedUrl(parsed);
  } catch {
    return null;
  }
}

function toAppleMusicEmbedUrl(parsed: URL): string {
  const embedUrl = new URL(parsed);
  embedUrl.hostname = 'embed.music.apple.com';
  return embedUrl.toString();
}

export function getTidalTrackId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname.replace('www.', '');
    if (hostname !== 'tidal.com' && hostname !== 'listen.tidal.com') return null;
    // Matches /track/{id} or /browse/track/{id}
    const match = /\/track\/(\d+)/.exec(parsed.pathname);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export function getReferenceType(url: string): ReferenceType {
  if (getSpotifyTrackId(url)) return 'spotify';
  if (getSpotifyPlaylistId(url)) return 'spotify-playlist';
  if (getYouTubeVideoId(url)) return 'youtube';
  if (getYouTubePlaylistId(url)) return 'youtube-playlist';
  if (getDeezerTrackId(url) || getDeezerShareUrl(url)) return 'deezer';
  if (getDeezerPlaylistId(url)) return 'deezer-playlist';
  if (getSoundCloudUrl(url)) return 'soundcloud';
  if (getAppleMusicEmbedUrl(url)) return 'apple-music';
  if (getAppleMusicPlaylistEmbedUrl(url)) return 'apple-music-playlist';
  if (getTidalTrackId(url)) return 'tidal';
  return 'other';
}

export type EmbedInfo =
  | { type: 'spotify'; trackId: string }
  | { type: 'spotify-playlist'; playlistId: string }
  | { type: 'youtube'; videoId: string }
  | { type: 'youtube-playlist'; playlistId: string }
  | { type: 'deezer'; trackId?: string; shareUrl?: string }
  | { type: 'deezer-playlist'; playlistId: string }
  | { type: 'soundcloud'; trackUrl: string }
  | { type: 'apple-music'; embedUrl: string }
  | { type: 'apple-music-playlist'; embedUrl: string }
  | { type: 'tidal'; trackId: string }
  | { type: 'other' }
  | null;

/**
 * Derives embed-specific parameters from a reference URL in a single pass.
 * Returns null when there is no active URL.
 */
export function getEmbedInfo(url: string | null): EmbedInfo {
  if (!url) return null;

  const spotifyId = getSpotifyTrackId(url);
  if (spotifyId) return { type: 'spotify', trackId: spotifyId };

  const spotifyPlaylistId = getSpotifyPlaylistId(url);
  if (spotifyPlaylistId) return { type: 'spotify-playlist', playlistId: spotifyPlaylistId };

  const ytId = getYouTubeVideoId(url);
  if (ytId) return { type: 'youtube', videoId: ytId };

  const ytPlaylistId = getYouTubePlaylistId(url);
  if (ytPlaylistId) return { type: 'youtube-playlist', playlistId: ytPlaylistId };

  const deezerId = getDeezerTrackId(url);
  const deezerShare = getDeezerShareUrl(url);
  if (deezerId || deezerShare)
    return { type: 'deezer', trackId: deezerId ?? undefined, shareUrl: deezerShare ?? undefined };

  const deezerPlaylistId = getDeezerPlaylistId(url);
  if (deezerPlaylistId) return { type: 'deezer-playlist', playlistId: deezerPlaylistId };

  const scUrl = getSoundCloudUrl(url);
  if (scUrl) return { type: 'soundcloud', trackUrl: scUrl };

  const appleUrl = getAppleMusicEmbedUrl(url);
  if (appleUrl) return { type: 'apple-music', embedUrl: appleUrl };

  const applePlaylistUrl = getAppleMusicPlaylistEmbedUrl(url);
  if (applePlaylistUrl) return { type: 'apple-music-playlist', embedUrl: applePlaylistUrl };

  const tidalId = getTidalTrackId(url);
  if (tidalId) return { type: 'tidal', trackId: tidalId };

  return { type: 'other' };
}

// ─── Chord transposition ──────────────────────────────────────────────────────

const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

/** Returns the chromatic index (0–11) for a note name like C, C#, Db, Bb, etc. */
function noteIndex(note: string): number {
  const idx = SHARPS.indexOf(note);
  if (idx !== -1) return idx;
  return FLATS.indexOf(note);
}

/**
 * Transposes a single note name by `semitones`.
 * `useFlats` controls the output spelling (sharp vs flat enharmonic).
 */
export function transposeNote(note: string, semitones: number, useFlats: boolean): string {
  const idx = noteIndex(note);
  if (idx === -1) return note; // unknown note — leave as-is
  const newIdx = (((idx + semitones) % 12) + 12) % 12;
  return useFlats ? FLATS[newIdx] : SHARPS[newIdx];
}

// Matches a note name (root or bass): A-G followed by optional # or b (single only)
const NOTE_RE = /^([A-G])(#{1,2}|b{1,2})?/;

/**
 * Transposes a single chord token (e.g. "F#m7/C#") by `semitones`.
 * `useFlats` controls output spelling for newly-created accidentals.
 */
export function transposeChordToken(chord: string, semitones: number, useFlats: boolean): string {
  const m = NOTE_RE.exec(chord);
  if (!m) return chord;

  const rawRoot = m[1] + (m[2] ?? '');
  let root = rawRoot;
  if (rawRoot.endsWith('##')) root = SHARPS[(noteIndex(m[1]) + 2) % 12];
  else if (rawRoot.endsWith('bb')) root = FLATS[(noteIndex(m[1]) - 2 + 12) % 12];

  const transposedRoot = transposeNote(root, semitones, useFlats);
  const suffix = chord.slice(rawRoot.length);

  // Handle bass note after '/' (e.g. "/C#")
  const bassMatch = /([/\\])([A-G])(#{1,2}|b{1,2})?(.*)$/.exec(suffix);
  if (bassMatch) {
    const sep = bassMatch[1];
    const rawBass = bassMatch[2] + (bassMatch[3] ?? '');
    let bass = rawBass;
    if (rawBass.endsWith('##')) bass = SHARPS[(noteIndex(bassMatch[2]) + 2) % 12];
    else if (rawBass.endsWith('bb')) bass = FLATS[(noteIndex(bassMatch[2]) - 2 + 12) % 12];
    const transposedBass = transposeNote(bass, semitones, useFlats);
    const beforeBass = suffix.slice(0, bassMatch.index);
    const afterBass = bassMatch[4];
    return transposedRoot + beforeBass + sep + transposedBass + afterBass;
  }

  return transposedRoot + suffix;
}

/**
 * Transposes all chord tokens in a chord-line string by `semitones`,
 * adjusting the spaces after each chord (and its closing brackets) so that
 * subsequent columns stay aligned.
 */
export function transposeLine(line: string, semitones: number, useFlats?: boolean): string {
  const resolvedUseFlats = useFlats ?? semitones < 0;
  const matches = Array.from(line.matchAll(CHORD_IN_LINE_RE));

  let result = line;
  for (const match of matches.reverse()) {
    const token = match[0];
    const transposed = transposeChordToken(token, semitones, resolvedUseFlats);
    const delta = transposed.length - token.length;

    const tokenStart = match.index;
    const tokenEnd = tokenStart + token.length;
    let closersEnd = tokenEnd;
    while (closersEnd < result.length && ')]|'.includes(result[closersEnd])) closersEnd++;
    let spacesEnd = closersEnd;
    while (spacesEnd < result.length && result[spacesEnd] === ' ') spacesEnd++;
    const spaces = spacesEnd - closersEnd;

    const newSpaces = spaces === 0 ? 0 : Math.max(1, spaces - delta);
    result =
      result.slice(0, tokenStart) +
      transposed +
      result.slice(tokenEnd, closersEnd) +
      ' '.repeat(newSpaces) +
      result.slice(spacesEnd);
  }

  return result.trimEnd();
}

/**
 * Swaps every accidental in a chord line: # ↔ b (enharmonic re-spelling, same pitch).
 */
export function swapAccidentals(line: string): string {
  const sharpCount = (line.match(/[A-G]#/g) ?? []).length;
  const flatCount = (line.match(/[A-G]b/g) ?? []).length;
  const targetFlats = sharpCount > flatCount;
  return transposeLine(line, 0, targetFlats);
}

/**
 * Derives a short acronym (1-3 chars) from a part name using pure text rules.
 */
export function deriveAcronym(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '';

  const trailingNumberMatch = /\s+(\d+)$/.exec(trimmed);
  const trailingNumber = trailingNumberMatch ? trailingNumberMatch[1] : '';
  const withoutNumber = trailingNumber
    ? trimmed.slice(0, -trailingNumberMatch![0].length)
    : trimmed;

  const segments = withoutNumber.split(/[\s\-]+/).filter(Boolean);
  const initials = segments
    .slice(0, 3)
    .map((s) => s.charAt(0).toUpperCase())
    .join('');

  return initials + trailingNumber;
}

/**
 * Returns true if two song parts have identical line content (type + text).
 * Ignores name and acronym — used for deduplication and propagation.
 */
export function isBlockEqual(a: Pick<ISongPart, 'lines'>, b: Pick<ISongPart, 'lines'>): boolean {
  if (a.lines.length !== b.lines.length) return false;
  return a.lines.every(
    (line, i) => line.type === b.lines[i].type && line.content === b.lines[i].content,
  );
}

// Matches guitar tablature lines like "E|4-12----------|" or "e|---0---2---|"
const guitarTabRegex = /^[A-Ga-g]#?\|[\d\-\/\\hpbrs~x|().^ ]+\|?\s*$/;

export function detectLineType(text: string): SongPartLineType {
  const trimmed = text.trim();
  if (trimmed === '') return 'lyrics';
  if (guitarTabRegex.test(trimmed)) return 'comments';
  const data = getChordsData(trimmed);
  return data.proportion >= 0.75 ? 'chords' : 'lyrics';
}

// ─── Numbered blocks for print view ──────────────────────────────────────────

export interface NumberedBlocksResult {
  numberedBlocks: INumberedSongPart[];
  compactedBlocks: INumberedSongPart[];
  acronymSequence: string[];
}

export function computeNumberedBlocks(blocks: ISongPart[]): NumberedBlocksResult {
  const simplifiedAcronymSequence: string[] = [];
  const simplifiedBlocks: INumberedSongPart[] = [];
  const sequencedBlocks: INumberedSongPart[] = [];

  for (let ix = 0; ix < blocks.length; ix++) {
    const sourceBlock = blocks[ix] ?? ({ lines: [] } as ISongPart);
    let added = false;
    let sequenceNumber: number | undefined = undefined;

    for (let jx = 0; jx < simplifiedBlocks.length; jx++) {
      const comparisonBlock = simplifiedBlocks[jx];
      if (isBlockEqual(sourceBlock, comparisonBlock)) {
        sequenceNumber = jx + 1;
        simplifiedAcronymSequence.push(comparisonBlock.acronym ?? String(sequenceNumber));
        added = true;
        break;
      }
    }

    if (sequenceNumber) {
      sequencedBlocks.push({ ...sourceBlock, sequence: sequenceNumber, isFirstAppearance: false });
    } else {
      sequencedBlocks.push({
        ...sourceBlock,
        sequence: simplifiedBlocks.length + 1,
        isFirstAppearance: true,
      });
    }

    if (!added) {
      simplifiedAcronymSequence.push(sourceBlock.acronym ?? String(simplifiedBlocks.length + 1));
      simplifiedBlocks.push({ ...sourceBlock, sequence: simplifiedBlocks.length + 1 });
    }
  }

  return {
    numberedBlocks: sequencedBlocks,
    compactedBlocks: simplifiedBlocks,
    acronymSequence: simplifiedAcronymSequence,
  };
}

/**
 * Returns the first Spotify URL found in a references array, or undefined.
 */
export function findSpotifyUrl(references?: { url: string }[]): string | undefined {
  return references?.find((ref) => ref.url.includes('spotify.com'))?.url;
}

// ─── Song text parser ─────────────────────────────────────────────────────────

interface ParsedSong {
  title: string;
  artist: string;
  blocks: ISongPart[];
}

// Zero-width characters some websites insert into copied text. They are not
// matched by \s, so they break whitespace-based chord detection.
const invisibleCharsRegex = /[\u200B-\u200D\u2060\uFEFF]/g;

/** Removes zero-width characters (e.g. U+200B) from pasted text. */
export function stripInvisibleChars(text: string): string {
  return text.replace(invisibleCharsRegex, '');
}

// Matches a line starting with a bracketed part title, e.g. "[Refrão]" or "[Intro] C  G"
const partHeaderRegex = /^(\s*\[([^\[\]]+)\])(.*)$/;

interface PartHeader {
  name: string;
  /** The header including leading whitespace, e.g. "[Intro]" */
  prefix: string;
  /** Whatever follows the header on the same line */
  rest: string;
}

/** Returns the part header if the line starts with a bracketed title (that is not a chord). */
function getPartHeader(line: string): PartHeader | null {
  const match = partHeaderRegex.exec(line);
  const name = match?.[2].trim();
  if (!match || !name || detectLineType(name) === 'chords') return null;
  return { name, prefix: match[1], rest: match[3] };
}

/** Returns the part name if the line is only a bracketed title, otherwise null. */
function getPartHeaderName(line: string): string | null {
  const header = getPartHeader(line);
  return header && header.rest.trim() === '' ? header.name : null;
}

/**
 * If the block starts with a bracketed title, removes it from the lines and
 * returns it as the block name. E.g. "[Intro] C  G" → name "Intro", line "C  G".
 */
function extractBlockName(lines: ISongPartLine[]): { name?: string; lines: ISongPartLine[] } {
  const header = lines.length > 0 ? getPartHeader(lines[0].content) : null;
  if (!header) return { lines };

  if (header.rest.trim() === '') {
    return { name: header.name, lines: lines.slice(1) };
  }

  // Keep chord columns aligned with the lyrics line below, otherwise drop the indentation
  const content =
    lines[1]?.type === 'lyrics'
      ? ' '.repeat(header.prefix.length) + header.rest
      : header.rest.trimStart();

  return {
    name: header.name,
    lines: [{ type: detectLineType(content), content }, ...lines.slice(1)],
  };
}

/** Returns the inner text if the whole line is wrapped in a single pair of parentheses. */
function unwrapParentheses(line: string): string | null {
  const match = /^\s*\((.*)\)\s*$/.exec(line);
  if (!match) return null;

  let depth = 0;
  for (const ch of match[1]) {
    if (ch === '(') depth++;
    if (ch === ')' && --depth < 0) return null; // e.g. "(C) (G)"
  }
  return depth === 0 ? match[1].trim() : null;
}

/** Removes wrapping parentheses from chord lines, e.g. "( C9  C )" → "C9  C", in blocks without lyrics. */
function unwrapChordOnlyLines(lines: ISongPartLine[]): ISongPartLine[] {
  if (lines.some((line) => line.type === 'lyrics')) return lines;

  return lines.map((line) => {
    if (line.type !== 'chords') return line;
    const inner = unwrapParentheses(line.content);
    return inner ? { ...line, content: inner } : line;
  });
}

/** Title/artist lines are neither chords nor bracketed part headers. */
function isTitleCandidate(line: string): boolean {
  return !!line && detectLineType(line) !== 'chords' && !line.startsWith('[');
}

export function parseSongText(fullText: string): ParsedSong {
  const rawLines = stripInvisibleChars(fullText).split(/\n/);

  // Strip leading and trailing empty lines
  while (rawLines.length > 0 && rawLines[0].trim() === '') rawLines.shift();
  while (rawLines.length > 0 && rawLines[rawLines.length - 1].trim() === '') rawLines.pop();

  let title = '';
  let artist = '';
  let bodyStart = 0;

  if (rawLines.length >= 3) {
    const firstLine = rawLines[0].trim();
    const secondLine = rawLines[1].trim();
    const thirdLine = rawLines[2].trim();

    if (isTitleCandidate(firstLine) && isTitleCandidate(secondLine) && thirdLine === '') {
      title = firstLine;
      artist = secondLine;
      bodyStart = 3;
    } else if (isTitleCandidate(firstLine) && secondLine === '') {
      title = firstLine;
      bodyStart = 2;
    }
  } else if (rawLines.length === 2) {
    const firstLine = rawLines[0].trim();
    const secondLine = rawLines[1].trim();

    if (isTitleCandidate(firstLine) && secondLine === '') {
      title = firstLine;
      bodyStart = 2;
    }
  }

  return { title, artist, blocks: parseSongBlocks(rawLines.slice(bodyStart)) };
}

/**
 * Parses song lines into blocks, splitting on empty lines.
 * 3 or more consecutive empty lines between parts insert an extra empty block.
 * A block consisting solely of a bracketed header (e.g. "[Refrão]") is not
 * kept as a block; it names the block that follows it instead. A header at the
 * start of a block (e.g. "[Intro] C  G") names that block.
 */
export function parseSongBlocks(lines: string[]): ISongPart[] {
  const rawLines = lines.map(stripInvisibleChars);
  const blocks: ISongPart[] = [];
  let currentLines: ISongPartLine[] = [];
  let emptyLineCount = 0;
  let pendingHeader: { name: string; line: ISongPartLine } | null = null;

  // A header not followed by a block (another header or end of text) is kept as a plain block
  const flushPendingHeader = () => {
    if (!pendingHeader) return;
    blocks.push({ id: blocks.length, lines: [pendingHeader.line] });
    pendingHeader = null;
  };

  const flushBlock = () => {
    const name = currentLines.length === 1 ? getPartHeaderName(currentLines[0].content) : null;
    if (name) {
      flushPendingHeader();
      pendingHeader = { name, line: currentLines[0] };
    } else {
      const extracted = extractBlockName(currentLines);
      // An inline header is more specific than a standalone one before the block
      if (extracted.name) flushPendingHeader();
      const blockName = extracted.name ?? pendingHeader?.name;
      pendingHeader = null;

      const block: ISongPart = { id: blocks.length, lines: unwrapChordOnlyLines(extracted.lines) };
      if (blockName) {
        block.name = blockName;
        block.acronym = deriveAcronym(blockName);
      }
      blocks.push(block);
    }
    currentLines = [];
  };

  for (const line of rawLines) {
    const isEmpty = line.trim() === '';

    if (isEmpty) {
      if (currentLines.length > 0 && emptyLineCount === 0) {
        // First empty line after content — flush the current block
        flushBlock();
      }
      emptyLineCount++;
      continue;
    }

    // Non-empty line: if we had ≥3 empty lines since the last block, insert an empty block
    // (unless a header is waiting for its block)
    if (emptyLineCount >= 3 && blocks.length > 0 && !pendingHeader) {
      blocks.push({
        id: blocks.length,
        lines: [],
      });
    }
    emptyLineCount = 0;

    currentLines.push({
      type: detectLineType(line),
      content: line,
    });
  }

  if (currentLines.length > 0) {
    flushBlock();
  }
  flushPendingHeader();

  return blocks;
}
