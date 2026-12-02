import { describe, it, expect } from 'vite-plus/test';

import { ISongPart, ISongPartLine } from '@/types';
import {
  layoutBlockForSlide,
  lyricsLinesBeforePart,
  partAtLine,
  songLayout,
  songSlides,
} from '../song-layout';

const lyrics = (content: string): ISongPartLine => ({ type: 'lyrics', content });
const chords = (content: string): ISongPartLine => ({ type: 'chords', content });
const comment = (content: string): ISongPartLine => ({ type: 'comments', content });

function layoutOf(...blocks: ISongPartLine[][]) {
  return songLayout({
    title: 'Song',
    artist: 'Artist',
    blocks: blocks.map((lines) => ({ lines }) as ISongPart),
  });
}

describe('songSlides', () => {
  it('adds a blank slide first and last, one slide per block', () => {
    const slides = songSlides(layoutOf([lyrics('A')], [lyrics('B')]));

    expect(slides).toHaveLength(4);
    expect(slides[0]).toEqual({});
    expect(slides[3]).toEqual({});
  });

  it('puts the title first on the first block and pairs lyrics lines into parts', () => {
    const slides = songSlides(
      layoutOf([lyrics('A'), chords('G D'), lyrics('B'), lyrics('C')], [lyrics('D')]),
    );

    expect(slides[1].content).toEqual([
      { type: 'title', title: 'Song', subtitle: 'Artist' },
      { type: 'lyrics', text: 'A\nB' },
      { type: 'lyrics', text: 'C' },
    ]);
    expect(slides[2].content).toEqual([{ type: 'lyrics', text: 'D' }]);
  });

  it('keeps an empty block as a slide with no content', () => {
    const slides = songSlides(layoutOf([lyrics('A')], []));

    expect(slides[2].content).toEqual([]);
  });

  it('leaves comments out of the slides', () => {
    const slides = songSlides(layoutOf([], [comment('Soft'), lyrics('A')]));

    expect(slides[2].content).toEqual([{ type: 'lyrics', text: 'A' }]);
  });
});

describe('songLayout comments', () => {
  const itemsOf = (lines: ISongPartLine[]) =>
    layoutOf([], lines)[1].items.map((item) =>
      item.kind === 'comment' ? `# ${item.text}` : item.kind === 'part' ? item.lines.join('/') : '',
    );

  it('places a comment before the part that follows it', () => {
    expect(
      itemsOf([comment('Soft'), lyrics('A'), lyrics('B'), comment('Build'), lyrics('C')]),
    ).toEqual(['# Soft', 'A/B', '# Build', 'C']);
  });

  it('places a comment inside a part after that part', () => {
    expect(itemsOf([lyrics('A'), comment('Hold'), lyrics('B'), lyrics('C')])).toEqual([
      'A/B',
      '# Hold',
      'C',
    ]);
  });

  it('places a comment after the last lyrics at the end', () => {
    expect(itemsOf([lyrics('A'), lyrics('B'), comment('Repeat x2')])).toEqual([
      'A/B',
      '# Repeat x2',
    ]);
  });

  it('keeps the comments of a block without lyrics', () => {
    expect(itemsOf([comment('Interlude')])).toEqual(['# Interlude']);
  });

  it('places comments of the first block after the title', () => {
    const [first] = layoutOf([comment('Intro'), lyrics('A')]);

    expect(first.items.map((item) => item.kind)).toEqual(['title', 'comment', 'part']);
  });

  it('ignores blank comments', () => {
    expect(itemsOf([comment('  '), lyrics('A')])).toEqual(['A']);
  });
});

describe('layoutBlockForSlide', () => {
  it('finds the block shown on a slide, and none for the blank slides', () => {
    const layout = layoutOf([lyrics('A')], [lyrics('B')]);

    expect(layoutBlockForSlide(layout, 2)).toBe(layout[1]);
    expect(layoutBlockForSlide(layout, 0)).toBeUndefined();
    expect(layoutBlockForSlide(layout, 3)).toBeUndefined();
  });
});

describe('partAtLine', () => {
  const [, block] = layoutOf(
    [],
    [chords('G'), lyrics('A'), lyrics('B'), chords('D'), lyrics('C'), lyrics('D')],
  );

  it('returns the part holding the line', () => {
    expect(partAtLine(block, 2)).toBe(0);
    expect(partAtLine(block, 4)).toBe(1);
  });

  it('returns the part of the last lyrics line before a non-lyrics line', () => {
    expect(partAtLine(block, 3)).toBe(0);
  });

  it('returns the first lyrics part for a line before any lyrics', () => {
    expect(partAtLine(block, 0)).toBe(0);
  });

  it('skips the title on the first block', () => {
    const [first] = layoutOf([chords('G'), lyrics('A')]);

    expect(partAtLine(first, 0)).toBe(1);
  });

  it('returns 0 for a block without lyrics', () => {
    const [first] = layoutOf([]);

    expect(partAtLine(first, 0)).toBe(0);
  });
});

describe('lyricsLinesBeforePart', () => {
  it('counts the lyrics lines in the parts before the given part', () => {
    const [first] = layoutOf([lyrics('A'), lyrics('B'), lyrics('C'), lyrics('D'), lyrics('E')]);

    expect(lyricsLinesBeforePart(first, 0)).toBe(0);
    expect(lyricsLinesBeforePart(first, 1)).toBe(0);
    expect(lyricsLinesBeforePart(first, 2)).toBe(2);
    expect(lyricsLinesBeforePart(first, 3)).toBe(4);
  });
});
