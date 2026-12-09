import { afterEach, describe, it, expect, vi } from 'vite-plus/test';
import type { TFunction } from 'i18next';
import {
  formatSongMeta,
  parseSongText,
  capitalizeText,
  detectLineType,
  transposeNote,
  transposeChordToken,
  transposeLine,
  swapAccidentals,
  getSpotifyTrackId,
  getYouTubeVideoId,
  getDeezerTrackId,
  getDeezerShareUrl,
  getDeezerPlaylistId,
  resolveDeezerShareUrl,
  getEmbedInfo,
  getSoundCloudUrl,
  getAppleMusicEmbedUrl,
  getAppleMusicPlaylistEmbedUrl,
  getTidalTrackId,
  getReferenceType,
} from '../songs';

describe('capitalizeText', () => {
  it('lowercases an all-uppercase single line and capitalizes the first letter', () => {
    expect(capitalizeText('HELLO WORLD')).toBe('Hello world');
  });

  it('capitalizes the first letter of a lowercase string', () => {
    expect(capitalizeText('hello world')).toBe('Hello world');
  });

  it('capitalizes after sentence-ending punctuation', () => {
    expect(capitalizeText('HELLO WORLD. HOW ARE YOU?')).toBe('Hello world. How are you?');
  });

  it('capitalizes after exclamation marks', () => {
    expect(capitalizeText('PRAISE HIM! GLORY TO GOD')).toBe('Praise him! Glory to god');
  });

  it("does not trim trailing whitespace (trimming is the caller's responsibility)", () => {
    expect(capitalizeText('HELLO   ')).toBe('Hello   ');
  });

  it('handles a single word', () => {
    expect(capitalizeText('ALELUIA')).toBe('Aleluia');
  });

  it('handles accented characters at the start', () => {
    expect(capitalizeText('ÔMEGA')).toBe('Ômega');
  });

  it('preserves an already correctly cased string', () => {
    expect(capitalizeText('Hello world')).toBe('Hello world');
  });
});

describe('parseSongText', () => {
  it('should parse a song with title, artist, and lyrics-only blocks', () => {
    const input = `Quebrantado
Vineyard

Eu olho para a cruz
Para a cruz eu vou
Do seu sofrer, participar
Sua obra, vou cantar

Meu salvador
Na cruz, mostrou
O amor do pai
O justo Deus`;

    const result = parseSongText(input);

    expect(result.title).toBe('Quebrantado');
    expect(result.artist).toBe('Vineyard');
    expect(result.blocks).toHaveLength(2);

    expect(result.blocks[0].lines).toEqual([
      { type: 'lyrics', content: 'Eu olho para a cruz' },
      { type: 'lyrics', content: 'Para a cruz eu vou' },
      { type: 'lyrics', content: 'Do seu sofrer, participar' },
      { type: 'lyrics', content: 'Sua obra, vou cantar' },
    ]);

    expect(result.blocks[1].lines).toEqual([
      { type: 'lyrics', content: 'Meu salvador' },
      { type: 'lyrics', content: 'Na cruz, mostrou' },
      { type: 'lyrics', content: 'O amor do pai' },
      { type: 'lyrics', content: 'O justo Deus' },
    ]);
  });

  it('should parse lyrics-only blocks without title or artist', () => {
    const input = `Eu olho para a cruz
Para a cruz eu vou
Do seu sofrer, participar
Sua obra, vou cantar

Meu salvador
Na cruz, mostrou
O amor do pai
O justo Deus`;

    const result = parseSongText(input);

    expect(result.title).toBe('');
    expect(result.artist).toBe('');
    expect(result.blocks).toHaveLength(2);

    expect(result.blocks[0].lines).toEqual([
      { type: 'lyrics', content: 'Eu olho para a cruz' },
      { type: 'lyrics', content: 'Para a cruz eu vou' },
      { type: 'lyrics', content: 'Do seu sofrer, participar' },
      { type: 'lyrics', content: 'Sua obra, vou cantar' },
    ]);

    expect(result.blocks[1].lines).toEqual([
      { type: 'lyrics', content: 'Meu salvador' },
      { type: 'lyrics', content: 'Na cruz, mostrou' },
      { type: 'lyrics', content: 'O amor do pai' },
      { type: 'lyrics', content: 'O justo Deus' },
    ]);
  });

  it('should parse blocks with chords and lyrics without title or artist', () => {
    const input = `F#            A#m
Nada nos separará
 F#                      A#m
Dos laços do Teu grande amor
 F#
De longe ouvimos o amor que chama
   A#m
Paixão profunda, bondade e graça
    G#
Se derramando

F#
É tão profundo tão imenso, e cobre-nos
 C#
Furioso, Poderoso, Abraça-nos
 F#
Só Ele pode devolver
                C#
A vida aos corações`;

    const result = parseSongText(input);

    expect(result.title).toBe('');
    expect(result.artist).toBe('');
    expect(result.blocks).toHaveLength(2);

    // First block: alternating chords and lyrics
    expect(result.blocks[0].lines).toHaveLength(10);
    expect(result.blocks[0].lines[0]).toEqual({ type: 'chords', content: 'F#            A#m' });
    expect(result.blocks[0].lines[1]).toEqual({ type: 'lyrics', content: 'Nada nos separará' });
    expect(result.blocks[0].lines[2]).toEqual({
      type: 'chords',
      content: ' F#                      A#m',
    });
    expect(result.blocks[0].lines[3]).toEqual({
      type: 'lyrics',
      content: 'Dos laços do Teu grande amor',
    });
    expect(result.blocks[0].lines[4]).toEqual({ type: 'chords', content: ' F#' });
    expect(result.blocks[0].lines[5]).toEqual({
      type: 'lyrics',
      content: 'De longe ouvimos o amor que chama',
    });
    expect(result.blocks[0].lines[6]).toEqual({ type: 'chords', content: '   A#m' });
    expect(result.blocks[0].lines[7]).toEqual({
      type: 'lyrics',
      content: 'Paixão profunda, bondade e graça',
    });
    expect(result.blocks[0].lines[8]).toEqual({ type: 'chords', content: '    G#' });
    expect(result.blocks[0].lines[9]).toEqual({ type: 'lyrics', content: 'Se derramando' });

    // Second block
    expect(result.blocks[1].lines).toHaveLength(8);
    expect(result.blocks[1].lines[0]).toEqual({ type: 'chords', content: 'F#' });
    expect(result.blocks[1].lines[1]).toEqual({
      type: 'lyrics',
      content: 'É tão profundo tão imenso, e cobre-nos',
    });
    expect(result.blocks[1].lines[2]).toEqual({ type: 'chords', content: ' C#' });
    expect(result.blocks[1].lines[3]).toEqual({
      type: 'lyrics',
      content: 'Furioso, Poderoso, Abraça-nos',
    });
    expect(result.blocks[1].lines[4]).toEqual({ type: 'chords', content: ' F#' });
    expect(result.blocks[1].lines[5]).toEqual({ type: 'lyrics', content: 'Só Ele pode devolver' });
    expect(result.blocks[1].lines[6]).toEqual({ type: 'chords', content: '                C#' });
    expect(result.blocks[1].lines[7]).toEqual({ type: 'lyrics', content: 'A vida aos corações' });
  });

  it('should handle leading and trailing empty lines', () => {
    const input = `

Quebrantado
Vineyard

Eu olho para a cruz

`;

    const result = parseSongText(input);

    expect(result.title).toBe('Quebrantado');
    expect(result.artist).toBe('Vineyard');
    expect(result.blocks).toHaveLength(1);
    expect(result.blocks[0].lines).toEqual([{ type: 'lyrics', content: 'Eu olho para a cruz' }]);
  });

  it('should parse a song with title only (no artist) followed by an empty line', () => {
    const input = `Quebrantado

Eu olho para a cruz
Para a cruz eu vou
Do seu sofrer, participar
Sua obra, vou cantar

Meu salvador
Na cruz, mostrou
O amor do pai
O justo Deus`;

    const result = parseSongText(input);

    expect(result.title).toBe('Quebrantado');
    expect(result.artist).toBe('');
    expect(result.blocks).toHaveLength(2);

    expect(result.blocks[0].lines).toEqual([
      { type: 'lyrics', content: 'Eu olho para a cruz' },
      { type: 'lyrics', content: 'Para a cruz eu vou' },
      { type: 'lyrics', content: 'Do seu sofrer, participar' },
      { type: 'lyrics', content: 'Sua obra, vou cantar' },
    ]);

    expect(result.blocks[1].lines).toEqual([
      { type: 'lyrics', content: 'Meu salvador' },
      { type: 'lyrics', content: 'Na cruz, mostrou' },
      { type: 'lyrics', content: 'O amor do pai' },
      { type: 'lyrics', content: 'O justo Deus' },
    ]);
  });

  it('should handle multiple consecutive empty lines between blocks', () => {
    const input = `Title

First block


Second block`;

    const result = parseSongText(input);

    expect(result.title).toBe('Title');
    expect(result.artist).toBe('');
    expect(result.blocks).toHaveLength(2);
    expect(result.blocks[0].lines).toEqual([{ type: 'lyrics', content: 'First block' }]);
    expect(result.blocks[1].lines).toEqual([{ type: 'lyrics', content: 'Second block' }]);
  });

  it('should return empty blocks for empty input', () => {
    const result = parseSongText('');

    expect(result.title).toBe('');
    expect(result.artist).toBe('');
    expect(result.blocks).toHaveLength(0);
  });

  it('should detect guitar tablature lines as comments', () => {
    const input = `E|4-12----------|
B|-----15-12/15-|
G|--------------|
D|--------------|
A|--------------|
E|--------------|

Am
Some lyrics here`;

    const result = parseSongText(input);

    expect(result.title).toBe('');
    expect(result.artist).toBe('');
    expect(result.blocks).toHaveLength(2);

    // Tab block: all lines should be comments
    expect(result.blocks[0].lines).toHaveLength(6);
    for (const line of result.blocks[0].lines) {
      expect(line.type).toBe('comments');
    }
    expect(result.blocks[0].lines[0]).toEqual({ type: 'comments', content: 'E|4-12----------|' });
    expect(result.blocks[0].lines[1]).toEqual({ type: 'comments', content: 'B|-----15-12/15-|' });

    // Second block: chord + lyrics
    expect(result.blocks[1].lines).toHaveLength(2);
    expect(result.blocks[1].lines[0].type).toBe('chords');
    expect(result.blocks[1].lines[1].type).toBe('lyrics');
  });

  it('should NOT insert an empty block between parts separated by 1 empty line', () => {
    // Use chord lines so the header detection does not consume lines as title/artist
    const input = `C G Am F
Verse line one

G C F G
Verse line two`;

    const result = parseSongText(input);

    expect(result.blocks).toHaveLength(2);
    expect(result.blocks[0].lines).toHaveLength(2);
    expect(result.blocks[1].lines).toHaveLength(2);
  });

  it('should NOT insert an empty block between parts separated by 2 empty lines', () => {
    const input = `C G Am F
Verse line one


G C F G
Verse line two`;

    const result = parseSongText(input);

    expect(result.blocks).toHaveLength(2);
    expect(result.blocks[0].lines).toHaveLength(2);
    expect(result.blocks[1].lines).toHaveLength(2);
  });

  it('should insert an empty block between parts separated by exactly 3 empty lines', () => {
    const input = `C G Am F
Verse line one



G C F G
Verse line two`;

    const result = parseSongText(input);

    expect(result.blocks).toHaveLength(3);
    expect(result.blocks[0].lines).toHaveLength(2);
    expect(result.blocks[1].lines).toHaveLength(0);
    expect(result.blocks[2].lines).toHaveLength(2);
  });

  it('should insert an empty block between parts separated by more than 3 empty lines', () => {
    const input = `C G Am F
Verse line one




G C F G
Verse line two`;

    const result = parseSongText(input);

    expect(result.blocks).toHaveLength(3);
    expect(result.blocks[0].lines).toHaveLength(2);
    expect(result.blocks[1].lines).toHaveLength(0);
    expect(result.blocks[2].lines).toHaveLength(2);
  });

  it('should insert multiple empty blocks when multiple 3+ empty line gaps exist', () => {
    const input = `C G Am
Part A



G C F
Part B



Am F C
Part C`;

    const result = parseSongText(input);

    expect(result.blocks).toHaveLength(5);
    expect(result.blocks[0].lines).toHaveLength(2);
    expect(result.blocks[1].lines).toHaveLength(0);
    expect(result.blocks[2].lines).toHaveLength(2);
    expect(result.blocks[3].lines).toHaveLength(0);
    expect(result.blocks[4].lines).toHaveLength(2);
  });

  it('should detect short chord-only lines as chords', () => {
    const input = `Am
Eu olho para cruz
F
E para cruz eu vou
  C
Meu Salvador
F#m7
Na cruz mostrou`;

    const result = parseSongText(input);

    expect(result.blocks).toHaveLength(1);
    expect(result.blocks[0].lines.map((l) => l.type)).toEqual([
      'chords',
      'lyrics',
      'chords',
      'lyrics',
      'chords',
      'lyrics',
      'chords',
      'lyrics',
    ]);
  });

  it('should use a bracketed header block as the name of the following block', () => {
    const input = `Quebrantado
Vineyard

[Intro]

C  G  Am  F

[Refrão]

C
  Pela cruz, me chamou

[Verso 2]
Meu Salvador`;

    const result = parseSongText(input);

    expect(result.blocks).toHaveLength(3);
    expect(result.blocks[0]).toEqual({
      id: 0,
      name: 'Intro',
      acronym: 'I',
      lines: [{ type: 'chords', content: 'C  G  Am  F' }],
    });
    expect(result.blocks[1]).toEqual({
      id: 1,
      name: 'Refrão',
      acronym: 'R',
      lines: [
        { type: 'chords', content: 'C' },
        { type: 'lyrics', content: '  Pela cruz, me chamou' },
      ],
    });
    // Header followed directly by content (no empty line) names its own block
    expect(result.blocks[2]).toEqual({
      id: 2,
      name: 'Verso 2',
      acronym: 'V2',
      lines: [{ type: 'lyrics', content: 'Meu Salvador' }],
    });
  });

  it('should use an inline header as the block name and keep the rest of the line', () => {
    const input = `[Intro] C  C4  C  C4

[Solo]   Am  F
         Some lyrics`;

    const result = parseSongText(input);

    expect(result.title).toBe('');
    expect(result.blocks).toHaveLength(2);
    expect(result.blocks[0]).toEqual({
      id: 0,
      name: 'Intro',
      acronym: 'I',
      lines: [{ type: 'chords', content: 'C  C4  C  C4' }],
    });
    // Followed by lyrics: header replaced by spaces to keep chord alignment
    expect(result.blocks[1].name).toBe('Solo');
    expect(result.blocks[1].lines).toEqual([
      { type: 'chords', content: '         Am  F' },
      { type: 'lyrics', content: '         Some lyrics' },
    ]);
  });

  it('should not treat a bracketed chord as a header', () => {
    const result = parseSongText(`C G\n[Am]\nLyrics`);

    expect(result.blocks[0].name).toBeUndefined();
    expect(result.blocks[0].lines[1].content).toBe('[Am]');
  });

  it('should ignore zero-width characters copied from websites', () => {
    const zw = '\u200B';
    const input = [
      `${zw}[Primeira Parte]`,
      '',
      `${zw}         C`,
      `${zw}Te amo, Deus`,
      `${zw}F7M/C                  C`,
      `${zw}      És fiel em todo tempo`,
    ].join('\n');

    const result = parseSongText(input);

    expect(result.blocks).toHaveLength(1);
    expect(result.blocks[0].name).toBe('Primeira Parte');
    expect(result.blocks[0].lines).toEqual([
      { type: 'chords', content: '         C' },
      { type: 'lyrics', content: 'Te amo, Deus' },
      { type: 'chords', content: 'F7M/C                  C' },
      { type: 'lyrics', content: '      És fiel em todo tempo' },
    ]);
  });

  it('should remove wrapping parentheses from chord lines in blocks without lyrics', () => {
    const input = `C G
Lyrics

( C9  C  C4 )
( C  C9  C  C4 )

(Am7(9))  (G)

( G )
Lyrics with chords`;

    const result = parseSongText(input);

    expect(result.blocks[1].lines).toEqual([
      { type: 'chords', content: 'C9  C  C4' },
      { type: 'chords', content: 'C  C9  C  C4' },
    ]);
    // Not a single wrapping pair: left untouched
    expect(result.blocks[2].lines[0].content).toBe('(Am7(9))  (G)');
    // Block has lyrics: left untouched
    expect(result.blocks[3].lines[0].content).toBe('( G )');
  });

  it('should not insert an empty block between a header and its block', () => {
    const input = `C G Am
Part A



[Refrão]



G C F
Part B`;

    const result = parseSongText(input);

    expect(result.blocks).toHaveLength(3);
    expect(result.blocks[1].lines).toHaveLength(0);
    expect(result.blocks[2].name).toBe('Refrão');
    expect(result.blocks[2].lines).toHaveLength(2);
  });

  it('should keep a header as a plain block when no block follows it', () => {
    const input = `C G Am
Part A

[Intro]

[Refrão]`;

    const result = parseSongText(input);

    expect(result.blocks).toHaveLength(3);
    expect(result.blocks[1]).toEqual({ id: 1, lines: [{ type: 'lyrics', content: '[Intro]' }] });
    expect(result.blocks[2]).toEqual({ id: 2, lines: [{ type: 'lyrics', content: '[Refrão]' }] });
  });
});

describe('formatSongMeta', () => {
  const t = ((key: string, options: { key?: string; bpm?: number }) =>
    key === 'meta.key'
      ? `Key: ${options.key ?? ''}`
      : `${options.bpm ?? ''} BPM`) as unknown as TFunction<'songs'>;

  it('joins the key and the BPM', () => {
    expect(formatSongMeta({ musicalKey: 'G', bpm: 72 }, t)).toBe('Key: G · 72 BPM');
  });

  it('shows only what the song has', () => {
    expect(formatSongMeta({ musicalKey: 'F#m' }, t)).toBe('Key: F#m');
    expect(formatSongMeta({ bpm: 120, musicalKey: '' }, t)).toBe('120 BPM');
  });

  it('returns null when the song has neither', () => {
    expect(formatSongMeta({ bpm: null, musicalKey: null }, t)).toBeNull();
  });
});

describe('detectLineType', () => {
  it.each([
    'C',
    '  G  ',
    'Cadd9',
    'Cdim',
    'Caug',
    'C°',
    'Bº',
    'Bm7b5',
    'Bm7(b5)',
    'E7(#9)',
    'G7(b9)',
    'C7/9',
    'C7(9/11)',
    'Cmaj7',
    'C7M(9)',
    'D/F#',
    'Am7/G',
    '(C)',
    '[C]',
    '( C9  C )',
    'N.C.',
  ])('detects the single chord line %j as chords', (line) => {
    expect(detectLineType(line)).toBe('chords');
  });

  it.each(['C - G - Am', '| C | G |', '|: C  G :|', 'C (2x)', 'C x2', 'Intro: C G', 'Solo: Am'])(
    'ignores separators, repeat markers and a leading label in %j',
    (line) => {
      expect(detectLineType(line)).toBe('chords');
    },
  );

  it.each([
    'e a',
    'a E',
    'Em casa a gente',
    'E a vida segue',
    'Amazing grace',
    'C Hello',
    'Intro:',
  ])('detects %j as lyrics', (line) => {
    expect(detectLineType(line)).toBe('lyrics');
  });

  it('detects guitar tablature as comments', () => {
    expect(detectLineType('e|---0---2---|')).toBe('comments');
  });
});

describe('transposeNote', () => {
  it('transposes up with sharps', () => {
    expect(transposeNote('C', 1, false)).toBe('C#');
    expect(transposeNote('B', 1, false)).toBe('C');
    expect(transposeNote('E', 1, false)).toBe('F');
  });

  it('transposes down with flats', () => {
    expect(transposeNote('C', -1, true)).toBe('B');
    expect(transposeNote('D', -1, true)).toBe('Db');
    expect(transposeNote('F', -1, true)).toBe('E');
  });

  it('wraps around the octave', () => {
    expect(transposeNote('C', 12, false)).toBe('C');
    expect(transposeNote('G#', 3, false)).toBe('B');
  });
});

describe('transposeChordToken', () => {
  it('transposes a simple chord up', () => {
    expect(transposeChordToken('C', 1, false)).toBe('C#');
    expect(transposeChordToken('B', 1, false)).toBe('C');
  });

  it('transposes minor keys', () => {
    expect(transposeChordToken('Dbm', 1, false)).toBe('Dm');
    expect(transposeChordToken('Bm', 1, true)).toBe('Cm');
  });

  it('transposes a chord with suffix', () => {
    expect(transposeChordToken('F#m', 1, false)).toBe('Gm');
    expect(transposeChordToken('Cmaj7', 2, false)).toBe('Dmaj7');
    expect(transposeChordToken('Asus4', -1, true)).toBe('Absus4');
  });

  it('transposes a chord with bass note', () => {
    expect(transposeChordToken('G/B', 1, false)).toBe('G#/C');
    expect(transposeChordToken('C/E', 2, false)).toBe('D/F#');
    expect(transposeChordToken('Cmaj7/E', 1, false)).toBe('C#maj7/F');
  });

  it('transposes flat chords', () => {
    expect(transposeChordToken('Bb', 2, false)).toBe('C');
    expect(transposeChordToken('Eb', -1, true)).toBe('D');
  });
});

describe('transposeLine', () => {
  it('transposes all chords in a line upward', () => {
    // C+1=C#, Am+1=A#m, F+1=F#, G+1=G#; spacing: C(1)→C#(2) eats 1 space, A#m(3) same as Am(2)+1 eats 1
    expect(transposeLine(' C  Am  F  G ', 1, false)).toBe(' C# A#m F# G#');
  });

  it('transposes all chords in a line downward with flats', () => {
    // C-1=B, Am-1=Abm, F-1=E, G-1=Gb
    expect(transposeLine(' C  Am  F  G ', -1, true)).toBe(' B  Abm E  Gb');
  });

  it('preserves column alignment when token length changes', () => {
    // D→E (same), Bm→C#m (+1 eats 1 trailing space), G→A (same), A→B (same)
    expect(transposeLine(' D    Bm   G    A', 2, false)).toBe(' E    C#m  A    B');
    // C#→C (-1, gain 1 space), Am→Abm (+1, eat 1 space), F#→F (-1, gain 1 space), G#→G (-1, gain 1 space)
    expect(transposeLine(' C#  Am  F#  G#', -1, true)).toBe(' C   Abm F   G');
  });

  it('transposes chords the line detection recognises', () => {
    expect(transposeLine('Cadd9  Bm7(b5)  Ddim', 2, false)).toBe('Dadd9  C#m7(b5) Edim');
  });

  it('keeps alignment for chords inside brackets', () => {
    expect(transposeLine('(C)    [G]   Am', 1, false)).toBe('(C#)   [G#]  A#m');
  });

  it('leaves labels and repeat markers untouched', () => {
    expect(transposeLine('Intro: C  G (2x)', 2, false)).toBe('Intro: D  A (2x)');
  });

  it('handles a line with a single chord', () => {
    expect(transposeLine(' Am ', 2, false)).toBe(' Bm');
  });
});

describe('swapAccidentals', () => {
  it('converts sharps to flats when sharps dominate', () => {
    expect(swapAccidentals(' C#  F#  G#')).toBe(' Db  Gb  Ab');
  });

  it('converts flats to sharps when flats dominate', () => {
    expect(swapAccidentals(' Db  Gb  Ab')).toBe(' C#  F#  G#');
  });

  it('handles mixed lines, converting everything to flats when sharps dominate', () => {
    // 2 sharps, 1 flat → target is flats; Bb is already flat so it stays Bb
    expect(swapAccidentals(' C#  F#  Bb')).toBe(' Db  Gb  Bb');
  });

  it('does not alter natural notes', () => {
    expect(swapAccidentals(' C  Am  F  G')).toBe(' C  Am  F  G');
  });
});

// ─── Reference URL helpers ────────────────────────────────────────────────────

describe('getSpotifyTrackId', () => {
  it('extracts track ID from a standard URL', () => {
    expect(getSpotifyTrackId('https://open.spotify.com/track/6rqhFgbbKwnb9MLmUQDhG6')).toBe(
      '6rqhFgbbKwnb9MLmUQDhG6',
    );
  });

  it('extracts track ID with query params', () => {
    expect(
      getSpotifyTrackId('https://open.spotify.com/track/6rqhFgbbKwnb9MLmUQDhG6?si=abc123'),
    ).toBe('6rqhFgbbKwnb9MLmUQDhG6');
  });

  it('returns null for non-track Spotify URLs', () => {
    expect(getSpotifyTrackId('https://open.spotify.com/album/4aawyAB9vmqN3uQ7FjRGTy')).toBeNull();
    expect(
      getSpotifyTrackId('https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M'),
    ).toBeNull();
  });

  it('returns null for non-Spotify URLs', () => {
    expect(getSpotifyTrackId('https://www.youtube.com/watch?v=abc')).toBeNull();
  });

  it('returns null for invalid URLs', () => {
    expect(getSpotifyTrackId('not-a-url')).toBeNull();
  });
});

describe('getYouTubeVideoId', () => {
  it('extracts video ID from standard youtube.com URL', () => {
    expect(getYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });

  it('extracts video ID from music.youtube.com', () => {
    expect(getYouTubeVideoId('https://music.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });

  it('extracts video ID from youtu.be short URL', () => {
    expect(getYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });

  it('returns null for youtube.com without v param', () => {
    expect(getYouTubeVideoId('https://www.youtube.com/channel/UC123')).toBeNull();
  });

  it('returns null for empty youtu.be path', () => {
    expect(getYouTubeVideoId('https://youtu.be/')).toBeNull();
  });

  it('returns null for non-YouTube URLs', () => {
    expect(getYouTubeVideoId('https://vimeo.com/123456')).toBeNull();
  });

  it('returns null for invalid URLs', () => {
    expect(getYouTubeVideoId('not-a-url')).toBeNull();
  });
});

describe('getDeezerTrackId', () => {
  it('extracts track ID from a standard URL', () => {
    expect(getDeezerTrackId('https://www.deezer.com/track/3135556')).toBe('3135556');
  });

  it('extracts track ID with locale prefix', () => {
    expect(getDeezerTrackId('https://www.deezer.com/en/track/3135556')).toBe('3135556');
    expect(getDeezerTrackId('https://www.deezer.com/pt-br/track/3135556')).toBe('3135556');
  });

  it('extracts track ID with query params', () => {
    expect(getDeezerTrackId('https://www.deezer.com/track/3135556?utm_source=test')).toBe(
      '3135556',
    );
  });

  it('returns null for non-track Deezer URLs', () => {
    expect(getDeezerTrackId('https://www.deezer.com/album/302127')).toBeNull();
    expect(getDeezerTrackId('https://www.deezer.com/playlist/1479458365')).toBeNull();
  });

  it('returns null for non-Deezer URLs', () => {
    expect(getDeezerTrackId('https://www.spotify.com/track/123')).toBeNull();
  });

  it('returns null for invalid URLs', () => {
    expect(getDeezerTrackId('not-a-url')).toBeNull();
  });
});

describe('getDeezerShareUrl', () => {
  it('returns the URL for a valid share link', () => {
    const url = 'https://link.deezer.com/s/32TkH6hCqKdAEKktEboCJ';
    expect(getDeezerShareUrl(url)).toBe(url);
  });

  it('returns null for standard deezer.com URLs', () => {
    expect(getDeezerShareUrl('https://www.deezer.com/track/3135556')).toBeNull();
  });

  it('returns null for link.deezer.com without /s/ path', () => {
    expect(getDeezerShareUrl('https://link.deezer.com/')).toBeNull();
    expect(getDeezerShareUrl('https://link.deezer.com/other')).toBeNull();
  });

  it('returns null for non-Deezer URLs', () => {
    expect(getDeezerShareUrl('https://www.spotify.com/track/123')).toBeNull();
  });

  it('returns null for invalid URLs', () => {
    expect(getDeezerShareUrl('not-a-url')).toBeNull();
  });
});

describe('getDeezerPlaylistId', () => {
  it('extracts playlist ID from a standard URL', () => {
    expect(getDeezerPlaylistId('https://www.deezer.com/playlist/1479458365')).toBe('1479458365');
  });

  it('extracts playlist ID with locale prefix and query params', () => {
    expect(getDeezerPlaylistId('https://www.deezer.com/pt-br/playlist/1479458365?utm=x')).toBe(
      '1479458365',
    );
  });

  it('returns null for non-playlist Deezer URLs', () => {
    expect(getDeezerPlaylistId('https://www.deezer.com/track/3135556')).toBeNull();
    expect(getDeezerPlaylistId('https://www.deezer.com/album/302127')).toBeNull();
  });

  it('returns null for non-Deezer and invalid URLs', () => {
    expect(getDeezerPlaylistId('https://open.spotify.com/playlist/123')).toBeNull();
    expect(getDeezerPlaylistId('not-a-url')).toBeNull();
  });
});

describe('resolveDeezerShareUrl', () => {
  const shareUrl = 'https://link.deezer.com/s/32TkH6hCqKdAEKktEboCJ';

  afterEach(() => vi.unstubAllGlobals());

  const stubResolvedUrl = (url: string) =>
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ url }))));

  it('resolves a share link to a track', async () => {
    stubResolvedUrl('https://www.deezer.com/en/track/3135556');
    await expect(resolveDeezerShareUrl(shareUrl)).resolves.toEqual({
      kind: 'track',
      id: '3135556',
    });
  });

  it('resolves a share link to a playlist', async () => {
    stubResolvedUrl('https://www.deezer.com/en/playlist/1479458365');
    await expect(resolveDeezerShareUrl(shareUrl)).resolves.toEqual({
      kind: 'playlist',
      id: '1479458365',
    });
  });

  it('returns null when the link resolves to something the widget cannot play', async () => {
    stubResolvedUrl('https://www.deezer.com/en/album/302127');
    await expect(resolveDeezerShareUrl(shareUrl)).resolves.toBeNull();
  });

  it('returns null when the API rejects the link', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 400 })));
    await expect(resolveDeezerShareUrl(shareUrl)).resolves.toBeNull();
  });
});

describe('getSoundCloudUrl', () => {
  it('returns the URL for a valid track URL', () => {
    const url = 'https://soundcloud.com/forss/flickermood';
    expect(getSoundCloudUrl(url)).toBe(url);
  });

  it('returns the URL with www prefix', () => {
    const url = 'https://www.soundcloud.com/artist/track-name';
    expect(getSoundCloudUrl(url)).toBe(url);
  });

  it('returns the URL for nested paths (sets)', () => {
    const url = 'https://soundcloud.com/artist/sets/album-name';
    expect(getSoundCloudUrl(url)).toBe(url);
  });

  it('returns null for soundcloud.com root (no track)', () => {
    expect(getSoundCloudUrl('https://soundcloud.com/')).toBeNull();
  });

  it('returns null for user-only URL (single segment)', () => {
    expect(getSoundCloudUrl('https://soundcloud.com/forss')).toBeNull();
  });

  it('returns null for non-SoundCloud URLs', () => {
    expect(getSoundCloudUrl('https://www.youtube.com/watch?v=abc')).toBeNull();
  });

  it('returns null for invalid URLs', () => {
    expect(getSoundCloudUrl('not-a-url')).toBeNull();
  });
});

describe('getAppleMusicPlaylistEmbedUrl', () => {
  it('transforms a public playlist URL to an embed URL', () => {
    expect(
      getAppleMusicPlaylistEmbedUrl(
        'https://music.apple.com/us/playlist/todays-hits/pl.f4d106fed2bd41149aaacabb233eb5eb',
      ),
    ).toBe(
      'https://embed.music.apple.com/us/playlist/todays-hits/pl.f4d106fed2bd41149aaacabb233eb5eb',
    );
  });

  it('accepts user-shared playlists and keeps query params', () => {
    expect(
      getAppleMusicPlaylistEmbedUrl(
        'https://music.apple.com/br/playlist/sunday/pl.u-8aAVXq4sZ?l=pt',
      ),
    ).toBe('https://embed.music.apple.com/br/playlist/sunday/pl.u-8aAVXq4sZ?l=pt');
  });

  it('returns null for private library playlists', () => {
    expect(
      getAppleMusicPlaylistEmbedUrl('https://music.apple.com/library/playlist/p.ZOAXxa6sZ'),
    ).toBeNull();
  });

  it('returns null for songs, albums and non-Apple Music URLs', () => {
    expect(
      getAppleMusicPlaylistEmbedUrl('https://music.apple.com/us/song/some-song/1440837643'),
    ).toBeNull();
    expect(
      getAppleMusicPlaylistEmbedUrl('https://music.apple.com/us/album/some-album/1440837641'),
    ).toBeNull();
    expect(getAppleMusicPlaylistEmbedUrl('https://open.spotify.com/playlist/abc')).toBeNull();
    expect(getAppleMusicPlaylistEmbedUrl('not-a-url')).toBeNull();
  });
});

describe('getAppleMusicEmbedUrl', () => {
  it('transforms an album URL to embed URL', () => {
    const url = 'https://music.apple.com/us/album/some-album/1440837641';
    const result = getAppleMusicEmbedUrl(url);
    expect(result).toBe('https://embed.music.apple.com/us/album/some-album/1440837641');
  });

  it('transforms an album URL with track param to embed URL', () => {
    const url = 'https://music.apple.com/us/album/some-album/1440837641?i=1440837643';
    const result = getAppleMusicEmbedUrl(url);
    expect(result).toBe(
      'https://embed.music.apple.com/us/album/some-album/1440837641?i=1440837643',
    );
  });

  it('transforms a song URL to embed URL', () => {
    const url = 'https://music.apple.com/us/song/some-song/1440837643';
    const result = getAppleMusicEmbedUrl(url);
    expect(result).toBe('https://embed.music.apple.com/us/song/some-song/1440837643');
  });

  it('returns null for non-album/song Apple Music URLs', () => {
    expect(getAppleMusicEmbedUrl('https://music.apple.com/us/artist/some-artist/123')).toBeNull();
    expect(
      getAppleMusicEmbedUrl('https://music.apple.com/us/playlist/some-playlist/pl.123'),
    ).toBeNull();
  });

  it('returns null for non-Apple Music URLs', () => {
    expect(getAppleMusicEmbedUrl('https://www.spotify.com/track/123')).toBeNull();
  });

  it('returns null for invalid URLs', () => {
    expect(getAppleMusicEmbedUrl('not-a-url')).toBeNull();
  });
});

describe('getTidalTrackId', () => {
  it('extracts track ID from tidal.com/browse/track URL', () => {
    expect(getTidalTrackId('https://tidal.com/browse/track/251380837')).toBe('251380837');
  });

  it('extracts track ID from listen.tidal.com/track URL', () => {
    expect(getTidalTrackId('https://listen.tidal.com/track/251380837')).toBe('251380837');
  });

  it('extracts track ID with query params', () => {
    expect(getTidalTrackId('https://tidal.com/browse/track/251380837?u')).toBe('251380837');
  });

  it('returns null for non-track Tidal URLs', () => {
    expect(getTidalTrackId('https://tidal.com/browse/album/251380835')).toBeNull();
    expect(getTidalTrackId('https://tidal.com/browse/playlist/abc-123')).toBeNull();
  });

  it('returns null for non-Tidal URLs', () => {
    expect(getTidalTrackId('https://www.spotify.com/track/123')).toBeNull();
  });

  it('returns null for invalid URLs', () => {
    expect(getTidalTrackId('not-a-url')).toBeNull();
  });
});

describe('getReferenceType', () => {
  it('identifies Spotify URLs', () => {
    expect(getReferenceType('https://open.spotify.com/track/6rqhFgbbKwnb9MLmUQDhG6')).toBe(
      'spotify',
    );
  });

  it('identifies YouTube URLs', () => {
    expect(getReferenceType('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('youtube');
    expect(getReferenceType('https://youtu.be/dQw4w9WgXcQ')).toBe('youtube');
    expect(getReferenceType('https://music.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('youtube');
  });

  it('identifies Deezer URLs', () => {
    expect(getReferenceType('https://www.deezer.com/track/3135556')).toBe('deezer');
    expect(getReferenceType('https://www.deezer.com/en/track/3135556')).toBe('deezer');
    expect(getReferenceType('https://link.deezer.com/s/32TkH6hCqKdAEKktEboCJ')).toBe('deezer');
  });

  it('identifies Deezer playlist URLs', () => {
    expect(getReferenceType('https://www.deezer.com/playlist/1479458365')).toBe('deezer-playlist');
    expect(getEmbedInfo('https://www.deezer.com/en/playlist/1479458365')).toEqual({
      type: 'deezer-playlist',
      playlistId: '1479458365',
    });
  });

  it('identifies SoundCloud URLs', () => {
    expect(getReferenceType('https://soundcloud.com/forss/flickermood')).toBe('soundcloud');
  });

  it('identifies Apple Music URLs', () => {
    expect(
      getReferenceType('https://music.apple.com/us/album/some-album/1440837641?i=1440837643'),
    ).toBe('apple-music');
    expect(getReferenceType('https://music.apple.com/us/song/some-song/1440837643')).toBe(
      'apple-music',
    );
  });

  it('identifies public Apple Music playlist URLs', () => {
    const url = 'https://music.apple.com/us/playlist/sunday/pl.u-8aAVXq4sZ';
    expect(getReferenceType(url)).toBe('apple-music-playlist');
    expect(getEmbedInfo(url)).toEqual({
      type: 'apple-music-playlist',
      embedUrl: 'https://embed.music.apple.com/us/playlist/sunday/pl.u-8aAVXq4sZ',
    });
    expect(getReferenceType('https://music.apple.com/library/playlist/p.ZOAXxa6sZ')).toBe('other');
  });

  it('identifies Tidal URLs', () => {
    expect(getReferenceType('https://tidal.com/browse/track/251380837')).toBe('tidal');
    expect(getReferenceType('https://listen.tidal.com/track/251380837')).toBe('tidal');
  });

  it('returns other for unrecognized URLs', () => {
    expect(getReferenceType('https://www.example.com/song')).toBe('other');
    expect(getReferenceType('https://bandcamp.com/track/something')).toBe('other');
  });
});
