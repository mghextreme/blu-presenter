import { describe, it, expect } from 'vite-plus/test';
import { IEditorPart, createEmptyLine, nextPartKey, renderEditorDOM } from '../song-editor-utils';
import {
  chordLineIndexesInRange,
  mergeIntoPreviousPart,
  mergeNextPartInto,
  rangePositions,
  splitChordsAndLyrics,
} from '../song-editor-dom-edits';

function part(lines: [string, ('lyrics' | 'chords')?][]): IEditorPart {
  return {
    key: nextPartKey(),
    lines: lines.map(([content, type = 'lyrics']) => ({ ...createEmptyLine(), content, type })),
  };
}

function render(parts: IEditorPart[]): HTMLDivElement {
  const editor = document.createElement('div');
  document.body.replaceChildren(editor);
  renderEditorDOM(editor, parts, null, () => {});
  return editor;
}

const lineEls = (editor: HTMLElement) => editor.querySelectorAll<HTMLElement>('.editor-line');
const partEls = (editor: HTMLElement) => editor.querySelectorAll<HTMLElement>('.editor-part');
const texts = (editor: HTMLElement) =>
  Array.from(partEls(editor), (p) => Array.from(p.children, (l) => l.textContent));

function rangeIn(editor: HTMLElement, from: [number, number], to: [number, number]): Range {
  const range = document.createRange();
  range.setStart(lineEls(editor)[from[0]].firstChild!, from[1]);
  range.setEnd(lineEls(editor)[to[0]].firstChild!, to[1]);
  return range;
}

describe('rangePositions', () => {
  it('converts a range inside lines to line indexes and text offsets', () => {
    const editor = render([part([['One'], ['Two']]), part([['Three']])]);

    expect(rangePositions(editor, rangeIn(editor, [1, 1], [2, 4]))).toEqual({
      start: { lineIndex: 1, offset: 1 },
      end: { lineIndex: 2, offset: 4 },
    });
  });

  it('moves points between lines to the nearest line inside the range', () => {
    const editor = render([part([['One']]), part([['Two'], ['Three']])]);
    const range = document.createRange();
    range.selectNodeContents(editor);

    expect(rangePositions(editor, range)).toEqual({
      start: { lineIndex: 0, offset: 0 },
      end: { lineIndex: 2, offset: 5 },
    });
  });
});

describe('splitChordsAndLyrics', () => {
  it('splits both lines at the same column', () => {
    const editor = render([part([['C     G', 'chords'], ['Hello world']])]);
    const [chords, lyrics] = lineEls(editor);

    expect(splitChordsAndLyrics(chords, lyrics, 6)).toBe(true);
    expect(texts(editor)).toEqual([['C     ', 'Hello ', 'G', 'world']]);
  });

  it('changes nothing when there are no chords after the column', () => {
    const editor = render([part([['C', 'chords'], ['Hello world']])]);
    const [chords, lyrics] = lineEls(editor);

    expect(splitChordsAndLyrics(chords, lyrics, 6)).toBe(false);
    expect(texts(editor)).toEqual([['C', 'Hello world']]);
  });
});

describe('merging parts', () => {
  it('merges a part into the previous one', () => {
    const editor = render([part([['A']]), part([['B'], ['C']])]);

    expect(mergeIntoPreviousPart(partEls(editor)[1])).toBe(true);
    expect(texts(editor)).toEqual([['A', 'B', 'C']]);
    expect(editor.querySelectorAll('[data-separator]')).toHaveLength(1);
  });

  it('merges the next part into a part', () => {
    const editor = render([part([['A']]), part([['B']])]);

    expect(mergeNextPartInto(partEls(editor)[0])).toBe(true);
    expect(texts(editor)).toEqual([['A', 'B']]);
  });

  it('does nothing without a neighbouring part', () => {
    const editor = render([part([['A']])]);

    expect(mergeIntoPreviousPart(partEls(editor)[0])).toBe(false);
    expect(mergeNextPartInto(partEls(editor)[0])).toBe(false);
  });
});

describe('chordLineIndexesInRange', () => {
  it('finds the chord lines the range touches', () => {
    const parts = [
      part([['C', 'chords'], ['la']]),
      part([['G', 'chords'], ['li'], ['D', 'chords']]),
    ];
    const editor = render(parts);

    const indexes = chordLineIndexesInRange(editor, parts, rangeIn(editor, [1, 1], [3, 1]));

    expect([...indexes]).toEqual([2]);
  });
});
