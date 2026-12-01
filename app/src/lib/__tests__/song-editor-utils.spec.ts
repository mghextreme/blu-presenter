import { describe, it, expect } from 'vite-plus/test';

import {
  IEditorPart,
  createEmptyLine,
  editorPartsToBlocks,
  nextPartKey,
  partsShareContent,
  splitAtDoubleEmpty,
} from '../song-editor-utils';

function part(lines: string[], name?: string): IEditorPart {
  return {
    key: nextPartKey(),
    name,
    lines: lines.map((content) => ({ ...createEmptyLine(), content })),
  };
}

describe('editorPartsToBlocks', () => {
  it('keeps an empty block between other blocks', () => {
    const blocks = editorPartsToBlocks([part(['Verse line']), part(['']), part(['Chorus line'])]);

    expect(blocks.map((b) => b.lines.map((l) => l.content))).toEqual([
      ['Verse line'],
      [],
      ['Chorus line'],
    ]);
  });

  it('drops blank lines inside a block', () => {
    const [block] = editorPartsToBlocks([part(['', 'Line', ' '])]);

    expect(block.lines.map((l) => l.content)).toEqual(['Line']);
  });

  it('drops unnamed empty blocks at the end', () => {
    const blocks = editorPartsToBlocks([part(['Verse line']), part(['']), part([''])]);

    expect(blocks).toHaveLength(1);
  });

  it('keeps a named empty block at the end', () => {
    const blocks = editorPartsToBlocks([part(['Verse line']), part([''], 'Outro'), part([''])]);

    expect(blocks.map((b) => b.name)).toEqual([undefined, 'Outro']);
  });
});

describe('partsShareContent', () => {
  it('matches parts with the same lines', () => {
    expect(partsShareContent(part(['Line']), part(['Line', '']))).toBe(true);
  });

  it('does not match parts with different lines', () => {
    expect(partsShareContent(part(['Line']), part(['Other']))).toBe(false);
  });

  it('does not match empty parts', () => {
    expect(partsShareContent(part(['']), part(['']))).toBe(false);
  });
});

describe('splitAtDoubleEmpty', () => {
  it('names a new part after a named part with the same lines', () => {
    const result = splitAtDoubleEmpty([part(['Chorus line'], 'Chorus'), part(['Chorus line'])]);

    expect(result.map((p) => p.name)).toEqual(['Chorus', 'Chorus']);
  });

  it('leaves a new empty part unnamed when a named empty part exists', () => {
    const result = splitAtDoubleEmpty([part([''], 'Interlude'), part(['Verse line', '', ''])]);

    expect(result.map((p) => p.name)).toEqual(['Interlude', undefined, undefined]);
  });
});
