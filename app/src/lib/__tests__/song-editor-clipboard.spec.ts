import { describe, it, expect } from 'vite-plus/test';
import { IEditorPart, createEmptyLine, nextPartKey } from '../song-editor-utils';
import {
  SONG_PARTS_MIME,
  copyParts,
  fromPlainText,
  readClipboard,
  toPlainText,
  writeClipboard,
} from '../song-editor-clipboard';

function part(lines: [string, ('lyrics' | 'chords')?][], name?: string): IEditorPart {
  return {
    key: nextPartKey(),
    name,
    acronym: name?.[0],
    lines: lines.map(([content, type = 'lyrics']) => ({ ...createEmptyLine(), content, type })),
  };
}

const song = [
  part([['C     G', 'chords'], ['Amazing grace']], 'Verse'),
  part([['Am    F', 'chords'], ['How sweet']], 'Chorus'),
];

describe('copyParts', () => {
  it('keeps the names of parts copied whole', () => {
    const copied = copyParts(song, { lineIndex: 0, offset: 0 }, { lineIndex: 3, offset: 9 });

    expect(copied.map((p) => p.name)).toEqual(['Verse', 'Chorus']);
    expect(copied[1].lines).toEqual([
      { content: 'Am    F', type: 'chords', manuallySet: false },
      { content: 'How sweet', type: 'lyrics', manuallySet: false },
    ]);
  });

  it('cuts the first and last lines, dropping the names of parts copied in part', () => {
    const copied = copyParts(song, { lineIndex: 1, offset: 8 }, { lineIndex: 2, offset: 2 });

    expect(copied).toEqual([
      { lines: [{ content: 'grace', type: 'lyrics', manuallySet: false }] },
      { lines: [{ content: 'Am', type: 'chords', manuallySet: false }] },
    ]);
  });
});

describe('toPlainText', () => {
  it('writes parts the way Import reads them', () => {
    const copied = copyParts(song, { lineIndex: 0, offset: 0 }, { lineIndex: 3, offset: 9 });

    expect(toPlainText(copied)).toBe(
      '[Verse]\nC     G\nAmazing grace\n\n[Chorus]\nAm    F\nHow sweet',
    );
  });

  it('copies text from a single part as is', () => {
    const copied = copyParts(song, { lineIndex: 1, offset: 0 }, { lineIndex: 1, offset: 7 });

    expect(toPlainText(copied)).toBe('Amazing');
  });
});

describe('fromPlainText', () => {
  it('splits parts on blank lines and names them from [Name] lines', () => {
    const parts = fromPlainText('[Verse]\r\nC  G\r\nHello\r\n\r\nWorld');

    expect(parts.map((p) => [p.name, p.lines.map((l) => [l.content, l.type])])).toEqual([
      [
        'Verse',
        [
          ['C  G', 'chords'],
          ['Hello', 'lyrics'],
        ],
      ],
      [undefined, [['World', 'lyrics']]],
    ]);
  });

  it('keeps text without parts line by line, including spaces and trailing line breaks', () => {
    expect(fromPlainText('  C  G\n').map((p) => p.lines.map((l) => l.content))).toEqual([
      ['  C  G', ''],
    ]);
  });
});

function clipboardData() {
  const data = new Map<string, string>();
  return {
    setData: (type: string, value: string) => void data.set(type, value),
    getData: (type: string) => data.get(type) ?? '',
  };
}

describe('writeClipboard and readClipboard', () => {
  it('round-trips parts with their names and line types', () => {
    const data = clipboardData();
    const copied = copyParts(song, { lineIndex: 0, offset: 0 }, { lineIndex: 3, offset: 9 });

    writeClipboard(data, copied);

    expect(readClipboard(data)).toEqual(copied);
  });

  it('reads the plain text when the parts data is not valid', () => {
    const data = clipboardData();
    data.setData(SONG_PARTS_MIME, '{"not":"parts"}');
    data.setData('text/plain', 'Hello');

    expect(readClipboard(data)).toEqual([
      { lines: [{ content: 'Hello', type: 'lyrics', manuallySet: false }] },
    ]);
  });
});
