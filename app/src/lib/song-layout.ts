import { ISlide, ISlideContent, ISlideTextContent, ISlideTitleContent, ISong } from '@/types';

export type SongLayoutItem =
  | { kind: 'title'; partIndex: number; title: string; subtitle?: string }
  | { kind: 'part'; partIndex: number; lines: string[]; lineIndexes: number[] }
  | { kind: 'comment'; text: string };

/** One song block as presented: its slide and the ordered items on it. */
export interface SongLayoutBlock {
  slideIndex: number;
  items: SongLayoutItem[];
}

type SongLayoutSource = Pick<ISong, 'title' | 'artist' | 'blocks'>;

const LYRICS_LINES_PER_PART = 2;

/**
 * Single source of truth for how a song is split into slides and parts:
 * a blank slide first and last, one slide per block, lyrics lines grouped
 * in pairs (parts), and the title as the first part of the first block.
 * Comments go before the part that follows them; a comment between the two
 * lines of a part goes after that part.
 */
export function songLayout(song: SongLayoutSource): SongLayoutBlock[] {
  return (song.blocks ?? []).map((block, blockIndex) => {
    const lines = block.lines ?? [];
    const parts: { lines: string[]; lineIndexes: number[] }[] = [];
    const comments: { text: string; beforePart: number }[] = [];
    let lyricsLinesBefore = 0;

    lines.forEach((line, lineIndex) => {
      if (line.type === 'lyrics') {
        if (lyricsLinesBefore % LYRICS_LINES_PER_PART === 0)
          parts.push({ lines: [], lineIndexes: [] });
        const part = parts[parts.length - 1];
        part.lines.push(line.content.trim());
        part.lineIndexes.push(lineIndex);
        lyricsLinesBefore++;
      } else if (line.type === 'comments' && line.content.trim() !== '') {
        comments.push({
          text: line.content.trim(),
          beforePart: Math.ceil(lyricsLinesBefore / LYRICS_LINES_PER_PART),
        });
      }
    });

    const items: SongLayoutItem[] = [];
    if (blockIndex === 0) {
      items.push({ kind: 'title', partIndex: 0, title: song.title, subtitle: song.artist });
    }
    const firstPartIndex = items.length;
    const commentsBefore = (partNumber: number) =>
      comments
        .filter((c) => c.beforePart === partNumber)
        .map((c): SongLayoutItem => ({ kind: 'comment', text: c.text }));

    parts.forEach((part, partNumber) => {
      items.push(...commentsBefore(partNumber));
      items.push({ kind: 'part', partIndex: firstPartIndex + partNumber, ...part });
    });
    items.push(...commentsBefore(parts.length));

    return { slideIndex: blockIndex + 1, items };
  });
}

export function songSlides(layout: SongLayoutBlock[]): ISlide[] {
  return [{}, ...layout.map((block) => ({ content: slideContent(block) })), {}];
}

function slideContent(block: SongLayoutBlock): ISlideContent[] {
  return block.items.flatMap((item): ISlideContent[] => {
    if (item.kind === 'title') {
      return [{ type: 'title', title: item.title, subtitle: item.subtitle } as ISlideTitleContent];
    }
    if (item.kind === 'part') {
      return [{ type: 'lyrics', text: item.lines.join('\n') } as ISlideTextContent];
    }
    return [];
  });
}

export function layoutBlockForSlide(
  layout: SongLayoutBlock[],
  slideIndex: number,
): SongLayoutBlock | undefined {
  return layout.find((block) => block.slideIndex === slideIndex);
}

/**
 * The part holding the last lyrics line at or before `lineIndex` of the
 * block, or its first lyrics part when the line comes before any lyrics.
 */
export function partAtLine(block: SongLayoutBlock, lineIndex: number): number {
  const parts = lyricsParts(block);
  const startedParts = parts.filter((part) => part.lineIndexes[0] <= lineIndex);
  const containing = startedParts[startedParts.length - 1] ?? parts[0];
  return containing?.partIndex ?? 0;
}

export function lyricsLinesBeforePart(block: SongLayoutBlock, partIndex: number): number {
  return lyricsParts(block)
    .filter((part) => part.partIndex < partIndex)
    .reduce((count, part) => count + part.lines.length, 0);
}

function lyricsParts(block: SongLayoutBlock) {
  return block.items.filter(
    (item): item is Extract<SongLayoutItem, { kind: 'part' }> => item.kind === 'part',
  );
}
