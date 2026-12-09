import { describe, it, expect } from 'vite-plus/test';

import {
  IEditorPart,
  blocksToEditorParts,
  createEmptyLine,
  editorPartsToBlocks,
  hasDoubleEmptyLine,
  isEditorDOMCanonical,
  nextPartKey,
  parseEditorDOM,
  partsShareContent,
  renderEditorDOM,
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

describe('hasDoubleEmptyLine', () => {
  it('finds two blank lines in a row', () => {
    expect(hasDoubleEmptyLine([part(['Line', ' ', ''])])).toBe(true);
  });

  it('ignores single blank lines', () => {
    expect(hasDoubleEmptyLine([part(['Line', '', 'Line', ''])])).toBe(false);
  });
});

describe('parseEditorDOM', () => {
  function renderParts(parts: IEditorPart[]): HTMLDivElement {
    const editor = document.createElement('div');
    renderEditorDOM(editor, parts, null, () => {});
    return editor;
  }

  function lineEl(editor: HTMLElement, index: number): HTMLElement {
    return editor.querySelectorAll<HTMLElement>('.editor-line')[index];
  }

  function contents(parts: IEditorPart[]): string[][] {
    return parts.map((p) => p.lines.map((l) => l.content));
  }

  it('reads back what was rendered, keeping the DOM canonical', () => {
    const current = [part(['C  G', 'Hello']), part(['World', ''])];
    const editor = renderParts(current);

    const { parts } = parseEditorDOM(editor, current);

    expect(contents(parts)).toEqual([
      ['C  G', 'Hello'],
      ['World', ''],
    ]);
    expect(parts.map((p) => p.key)).toEqual(current.map((p) => p.key));
    expect(isEditorDOMCanonical(editor, parts)).toBe(true);
  });

  it('detects the type again when a line that was not set manually is edited', () => {
    const current = [part(['Hello'])];
    const editor = renderParts(current);
    lineEl(editor, 0).textContent = 'Cadd9';

    const { parts } = parseEditorDOM(editor, current);

    expect(parts[0].lines[0].type).toBe('chords');
    expect(parts[0].lines[0].key).toBe(current[0].lines[0].key);
  });

  it('keeps the type of loaded lines while they are edited', () => {
    const current = blocksToEditorParts([{ id: 0, lines: [{ type: 'lyrics', content: 'Hello' }] }]);
    const editor = renderParts(current);
    lineEl(editor, 0).textContent = 'C  G';

    const { parts } = parseEditorDOM(editor, current);

    expect(parts[0].lines[0].type).toBe('lyrics');
  });

  it('gives a line cloned by Enter a new key and a detected type', () => {
    const current = blocksToEditorParts([{ id: 0, lines: [{ type: 'lyrics', content: 'Hello' }] }]);
    const editor = renderParts(current);
    const clone = lineEl(editor, 0).cloneNode() as HTMLElement;
    clone.textContent = 'Am';
    lineEl(editor, 0).after(clone);

    const { parts } = parseEditorDOM(editor, current);

    const [original, cloned] = parts[0].lines;
    expect(original.key).toBe(current[0].lines[0].key);
    expect(cloned.key).not.toBe(original.key);
    expect(cloned.type).toBe('chords');
  });

  it('flattens inline formatting the browser added to a line', () => {
    const current = [part(['Hello world'])];
    const editor = renderParts(current);
    lineEl(editor, 0).innerHTML =
      'Hello world<span style="color: rgb(37, 99, 235); font-weight: 700;">C  G</span><b>!</b>';

    const { parts } = parseEditorDOM(editor, current);

    expect(contents(parts)).toEqual([['Hello worldC  G!']]);
    expect(isEditorDOMCanonical(editor, parts)).toBe(false);
  });

  it('splits lines at line breaks, ignoring the break that ends a line', () => {
    const current = [part(['x'])];
    const editor = renderParts(current);
    lineEl(editor, 0).innerHTML = 'Hello\nZ world<br>Last<br>';

    const { parts } = parseEditorDOM(editor, current);

    expect(contents(parts)).toEqual([['Hello', 'Z world', 'Last']]);
  });

  it('locates the caret in the line text across inline elements and line breaks', () => {
    const current = [part(['C  G', 'x'])];
    const editor = renderParts(current);
    lineEl(editor, 1).innerHTML = 'He<span>llo\nwor</span>ld';
    const span = lineEl(editor, 1).querySelector('span')!.firstChild!;

    const { caret } = parseEditorDOM(editor, current, { node: span, offset: 6 });

    expect(caret).toEqual({ lineIndex: 2, offset: 2 });
  });

  it('puts content left outside any part into a part', () => {
    const current = [part(['Hello'])];
    const editor = document.createElement('div');
    editor.innerHTML = 'abc';

    const { parts } = parseEditorDOM(editor, current);

    expect(contents(parts)).toEqual([['abc']]);
    expect(isEditorDOMCanonical(editor, parts)).toBe(false);
  });

  it('reports a part whose separator was deleted as not canonical', () => {
    const current = [part(['Hello']), part(['World'])];
    const editor = renderParts(current);
    editor.querySelectorAll('[data-separator]')[1].remove();

    const { parts } = parseEditorDOM(editor, current);

    expect(contents(parts)).toEqual([['Hello'], ['World']]);
    expect(isEditorDOMCanonical(editor, parts)).toBe(false);
  });
});
