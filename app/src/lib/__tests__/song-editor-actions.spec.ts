import { describe, it, expect } from 'vite-plus/test';
import { IEditorPart, createEmptyLine, nextPartKey } from '../song-editor-utils';
import {
  chordLineIndexes,
  cutRange,
  cycleLineTypeAt,
  deleteRange,
  duplicatePart,
  insertParts,
  prefersFlats,
  removePart,
  renamePart,
  setPartAcronym,
  transformLines,
} from '../song-editor-actions';

function part(lines: [string, ('lyrics' | 'chords')?][], name?: string): IEditorPart {
  return {
    key: nextPartKey(),
    name,
    lines: lines.map(([content, type = 'lyrics']) => ({ ...createEmptyLine(), content, type })),
  };
}

const contents = (parts: IEditorPart[]) => parts.map((p) => p.lines.map((l) => l.content));

describe('renamePart', () => {
  it('renames parts with the same lines too, deriving the acronym', () => {
    const parts = [part([['Chorus']]), part([['Verse']]), part([['Chorus']])];

    const renamed = renamePart(parts, 0, 'Chorus 2');

    expect(renamed.map((p) => [p.name, p.acronym])).toEqual([
      ['Chorus 2', 'C2'],
      [undefined, undefined],
      ['Chorus 2', 'C2'],
    ]);
  });

  it('clears the name and acronym when the name is empty', () => {
    const [renamed] = renamePart([part([['Line']], 'Verse')], 0, '');

    expect([renamed.name, renamed.acronym]).toEqual([undefined, undefined]);
  });
});

describe('setPartAcronym', () => {
  it('changes only that part', () => {
    const parts = [part([['A']]), part([['B']])];

    expect(setPartAcronym(parts, 1, 'X').map((p) => p.acronym)).toEqual([undefined, 'X']);
  });
});

describe('duplicatePart', () => {
  it('inserts a copy with a new key right after the part', () => {
    const parts = [part([['A']], 'Verse'), part([['B']])];

    const result = duplicatePart(parts, 0);

    expect(contents(result)).toEqual([['A'], ['A'], ['B']]);
    expect(result[1].name).toBe('Verse');
    expect(result[1].key).not.toBe(result[0].key);
  });
});

describe('removePart', () => {
  it('removes the part', () => {
    expect(contents(removePart([part([['A']]), part([['B']])], 0))).toEqual([['B']]);
  });

  it('keeps the only part', () => {
    expect(contents(removePart([part([['A']])], 0))).toEqual([['A']]);
  });
});

describe('cycleLineTypeAt', () => {
  it('sets the next type and marks the line as set manually', () => {
    const [{ lines }] = cycleLineTypeAt([part([['A'], ['B']])], 0, 1);

    expect(lines.map((l) => [l.type, l.manuallySet])).toEqual([
      ['lyrics', false],
      ['chords', true],
    ]);
  });
});

describe('prefersFlats', () => {
  it('counts accidentals on chord lines only', () => {
    expect(prefersFlats([part([['Bb  Eb', 'chords'], ['C# F# G#']])])).toBe(true);
    expect(prefersFlats([part([['C#  Bb  F#', 'chords']])])).toBe(false);
  });
});

describe('chordLineIndexes and transformLines', () => {
  it('transforms the chord lines, counting lines across parts', () => {
    const parts = [part([['C', 'chords'], ['la']]), part([['G', 'chords']])];

    const indexes = chordLineIndexes(parts);
    const result = transformLines(parts, indexes, (content) => content.toLowerCase() + '!');

    expect([...indexes]).toEqual([0, 2]);
    expect(contents(result)).toEqual([['c!', 'la'], ['g!']]);
  });
});

describe('deleteRange', () => {
  it('joins the text around the range and merges the parts it spans', () => {
    const parts = [part([['One'], ['Two']], 'Verse'), part([['Three'], ['Four']], 'Chorus')];

    const result = deleteRange(parts, { lineIndex: 1, offset: 1 }, { lineIndex: 2, offset: 2 });

    expect(contents(result)).toEqual([['One', 'Tree', 'Four']]);
    expect(result[0].name).toBe('Verse');
  });

  it('detects the type of the joined line again', () => {
    const parts = [part([['Hello'], ['C  G', 'chords']])];

    const [{ lines }] = deleteRange(
      parts,
      { lineIndex: 0, offset: 0 },
      { lineIndex: 1, offset: 0 },
    );

    expect(lines.map((l) => [l.content, l.type])).toEqual([['C  G', 'chords']]);
  });
});

describe('cutRange', () => {
  const song = () => [
    part([['One']], 'Verse'),
    part([['Two'], ['Three']], 'Chorus'),
    part([['Four']]),
  ];

  it('removes the parts it covers whole, leaving the caret at the next part', () => {
    const result = cutRange(song(), { lineIndex: 1, offset: 0 }, { lineIndex: 2, offset: 5 });

    expect(contents(result.parts)).toEqual([['One'], ['Four']]);
    expect(result.caret).toEqual({ lineIndex: 1, offset: 0 });
  });

  it('leaves the caret at the end of the previous part after cutting the last parts', () => {
    const result = cutRange(song(), { lineIndex: 1, offset: 0 }, { lineIndex: 3, offset: 4 });

    expect(contents(result.parts)).toEqual([['One']]);
    expect(result.caret).toEqual({ lineIndex: 0, offset: 3 });
  });

  it('keeps an empty part after cutting everything', () => {
    const result = cutRange(song(), { lineIndex: 0, offset: 0 }, { lineIndex: 3, offset: 4 });

    expect(contents(result.parts)).toEqual([['']]);
  });

  it('only deletes the text when the range covers part of a part', () => {
    const result = cutRange(song(), { lineIndex: 1, offset: 0 }, { lineIndex: 2, offset: 3 });

    expect(contents(result.parts)).toEqual([['One'], ['ee'], ['Four']]);
  });
});

describe('insertParts', () => {
  const pasted = (name: string | undefined, lines: string[]) => ({
    name,
    acronym: name?.[0],
    lines: lines.map((content) => ({ content, type: 'lyrics' as const, manuallySet: false })),
  });

  it('inserts a single unnamed part as text at the caret', () => {
    const parts = [part([['Hello world']])];

    const result = insertParts(parts, { lineIndex: 0, offset: 6 }, [
      pasted(undefined, ['big', 'new ']),
    ]);

    expect(contents(result.parts)).toEqual([['Hello big', 'new world']]);
    expect(result.caret).toEqual({ lineIndex: 1, offset: 4 });
  });

  it('splits the part at the caret around pasted parts, keeping their names', () => {
    const parts = [part([['One'], ['Two three']], 'Verse'), part([['Last']])];

    const result = insertParts(parts, { lineIndex: 1, offset: 4 }, [
      pasted('Chorus', ['Sing']),
      pasted(undefined, ['Bridge line']),
    ]);

    expect(contents(result.parts)).toEqual([
      ['One', 'Two '],
      ['Sing'],
      ['Bridge line'],
      ['three'],
      ['Last'],
    ]);
    expect(result.parts.map((p) => p.name)).toEqual([
      'Verse',
      'Chorus',
      undefined,
      undefined,
      undefined,
    ]);
    expect(result.caret).toEqual({ lineIndex: 3, offset: 11 });
  });

  it('leaves out an empty half when pasting at the start of a part', () => {
    const parts = [part([['One']], 'Verse')];

    const result = insertParts(parts, { lineIndex: 0, offset: 0 }, [pasted('Chorus', ['Sing'])]);

    expect(contents(result.parts)).toEqual([['Sing'], ['One']]);
    expect(result.parts.map((p) => p.name)).toEqual(['Chorus', 'Verse']);
  });

  it('replaces a part that only had an empty line', () => {
    const parts = [part([['']])];

    const result = insertParts(parts, { lineIndex: 0, offset: 0 }, [
      pasted('Verse', ['One']),
      pasted('Chorus', ['Two']),
    ]);

    expect(contents(result.parts)).toEqual([['One'], ['Two']]);
  });
});
