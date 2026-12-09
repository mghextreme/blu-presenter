import { ISongPart, SongPartLineType } from '@/types';
import { detectLineType, isBlockEqual } from '@/lib/songs';

// ─── Types ──────────────────────────────────────────────────────

export interface IEditorLine {
  /**
   * Stable per-line identity. Allows the editor to anchor metadata
   * (type, manuallySet) to a specific line of content rather than to
   * a positional index that shifts on insert/delete.
   */
  key: number;
  content: string;
  type: SongPartLineType;
  manuallySet: boolean;
}

export interface IEditorPart {
  key: number;
  lines: IEditorLine[];
  name?: string;
  acronym?: string;
}

export interface SavedSelection {
  anchorIdx: number;
  anchorOffset: number;
  focusIdx: number;
  focusOffset: number;
}

export interface SepPos {
  key: number;
  partIndex: number;
  top: number;
}

export interface GutterLine {
  partIndex: number;
  lineIndex: number;
  line: IEditorLine;
  top: number;
  height: number;
}

// ─── Constants ──────────────────────────────────────────────────

export function createEmptyLine(): IEditorLine {
  return { key: nextLineKey(), content: '', type: 'lyrics', manuallySet: false };
}

const LINE_TYPES: SongPartLineType[] = ['lyrics', 'chords', 'comments'];

export const PART_ATTR = 'data-part-key';
export const SEP_ATTR = 'data-separator';
export const LINE_ATTR = 'data-line-key';

// ─── Pure utility functions ─────────────────────────────────────

let globalPartKeyCounter = 0;
let globalLineKeyCounter = 0;

export function nextPartKey(): number {
  return globalPartKeyCounter++;
}

export function nextLineKey(): number {
  return globalLineKeyCounter++;
}

export function cycleLineType(current: SongPartLineType): SongPartLineType {
  const idx = LINE_TYPES.indexOf(current);
  return LINE_TYPES[(idx + 1) % LINE_TYPES.length];
}

export function blocksToEditorParts(blocks: ISongPart[]): IEditorPart[] {
  if (!blocks || blocks.length === 0) {
    return [{ key: nextPartKey(), lines: [createEmptyLine()] }];
  }
  return blocks.map((block) => ({
    key: nextPartKey(),
    name: block.name,
    acronym: block.acronym,
    lines:
      block.lines.length > 0
        ? block.lines.map((line) => ({
            key: nextLineKey(),
            content: line.content,
            type: line.type,
            manuallySet: true,
          }))
        : [createEmptyLine()],
  }));
}

/**
 * Empty blocks are kept (e.g. an instrumental interlude), except unnamed ones
 * at the end, which are leftovers from pressing Enter twice after the last line.
 */
export function editorPartsToBlocks(parts: IEditorPart[]): ISongPart[] {
  const blocks: ISongPart[] = parts.map((part, ix) => ({
    id: ix,
    name: part.name,
    acronym: part.acronym,
    lines: compactSongLines(part.lines),
  }));

  while (blocks.length > 0 && isUnnamedEmptyBlock(blocks[blocks.length - 1])) {
    blocks.pop();
  }

  return blocks;
}

function isUnnamedEmptyBlock(block: ISongPart): boolean {
  return block.lines.length === 0 && !block.name;
}

/** Empty parts never share content, so naming one empty part doesn't rename the others. */
export function partsShareContent(a: IEditorPart, b: IEditorPart): boolean {
  const aLines = compactSongLines(a.lines);
  return aLines.length > 0 && isBlockEqual({ lines: aLines }, { lines: compactSongLines(b.lines) });
}

function compactSongLines(lines: IEditorLine[]) {
  const compacted: { type: SongPartLineType; content: string }[] = [];
  for (const line of lines) {
    if (line.content.trim() !== '') {
      compacted.push({
        type: line.type,
        content: line.content,
      });
    }
  }

  return compacted;
}

export function lineClassName(type: SongPartLineType): string {
  switch (type) {
    case 'chords':
      return 'editor-line font-bold text-primary';
    case 'comments':
      return 'editor-line italic text-green-600 dark:text-green-600';
    default:
      return 'editor-line';
  }
}

function isBlankLine(line: IEditorLine | undefined): boolean {
  return line !== undefined && line.content.trim() === '';
}

/** Pressing Enter twice leaves two blank lines in a row, which ends the part. */
export function hasDoubleEmptyLine(parts: IEditorPart[]): boolean {
  return parts.some((part) =>
    part.lines.some((line, i) => isBlankLine(line) && isBlankLine(part.lines[i + 1])),
  );
}

/**
 * Splits parts at double-empty-line boundaries and propagates names
 * from content-equal parts.
 */
export function splitAtDoubleEmpty(input: IEditorPart[]): IEditorPart[] {
  const result: IEditorPart[] = [];
  for (const part of input) {
    let buf: IEditorLine[] = [];
    let isFirst = true;
    for (let i = 0; i < part.lines.length; i++) {
      const line = part.lines[i];
      const next = part.lines[i + 1];
      if (isBlankLine(line) && isBlankLine(next)) {
        if (buf.length > 0 || isFirst) {
          result.push({
            key: isFirst ? part.key : nextPartKey(),
            name: isFirst ? part.name : undefined,
            acronym: isFirst ? part.acronym : undefined,
            lines: buf.length > 0 ? buf : [createEmptyLine()],
          });
          isFirst = false;
        }
        buf = [];
        i++; // skip next empty line
        continue;
      }
      buf.push(line);
    }
    result.push({
      key: isFirst ? part.key : nextPartKey(),
      name: isFirst ? part.name : undefined,
      acronym: isFirst ? part.acronym : undefined,
      lines: buf.length > 0 ? buf : [createEmptyLine()],
    });
  }

  // For any newly created part without a name, check if its content matches
  // an existing named part in the result and inherit that name + acronym.
  for (let i = 0; i < result.length; i++) {
    if (result[i].name) continue;
    const match = result.find(
      (other, j) => j !== i && !!other.name && partsShareContent(result[i], other),
    );
    if (match) {
      result[i] = { ...result[i], name: match.name, acronym: match.acronym };
    }
  }

  return result;
}

// ─── Reading the contentEditable DOM ────────────────────────────

export interface DomPoint {
  node: Node;
  offset: number;
}

export interface EditorCaret {
  /** Index of the line among all lines of all parts */
  lineIndex: number;
  /** Text offset within that line */
  offset: number;
}

interface DomLine {
  key: number | null;
  content: string;
}

interface DomPart {
  key: number | null;
  lines: DomLine[];
}

const BLOCK_TAGS = new Set([
  'DIV',
  'P',
  'LI',
  'UL',
  'OL',
  'PRE',
  'BLOCKQUOTE',
  'TABLE',
  'TR',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
]);

function readKeyAttr(el: Element, attr: string): number | null {
  const value = el.getAttribute(attr);
  return value === null || value === '' || Number.isNaN(Number(value)) ? null : Number(value);
}

/**
 * Reads the parts and lines the user sees, whatever markup the browser left
 * behind: inline formatting is flattened to text, and `<br>`, `\n` and nested
 * blocks start new lines. A `<br>` or `\n` that ends a block only terminates
 * it, as the browser renders it. Also returns where `caretPoint` falls.
 */
function readEditorDOM(
  editor: HTMLElement,
  caretPoint: DomPoint | null,
): { parts: DomPart[]; caret: EditorCaret | null } {
  const parts: DomPart[] = [];
  let part: DomPart | null = null;
  let line: DomLine | null = null;
  let lineIndex = -1;
  let pendingBreak = false;
  let caret: EditorCaret | null = null;
  // The caret sits between lines (e.g. between two line divs, or after a
  // line break): it belongs at the start of the next line, if any.
  let caretBeforeNextLine = false;

  const openPart = (key: number | null) => {
    part = { key, lines: [] };
    parts.push(part);
    line = null;
    pendingBreak = false;
  };

  const openLine = (key: number | null): DomLine => {
    if (!part) openPart(null);
    const opened: DomLine = { key, content: '' };
    part!.lines.push(opened);
    line = opened;
    lineIndex++;
    pendingBreak = false;
    if (caretBeforeNextLine) {
      caret = { lineIndex, offset: 0 };
      caretBeforeNextLine = false;
    }
    return opened;
  };

  const closeBlock = () => {
    if (caretBeforeNextLine && line) {
      caret = { lineIndex, offset: line.content.length };
      caretBeforeNextLine = false;
    }
    line = null;
    pendingBreak = false;
  };

  const currentLine = (): DomLine => (!line || pendingBreak ? openLine(null) : line);

  const lineBreak = () => {
    if (!line || pendingBreak) openLine(null);
    pendingBreak = true;
  };

  const markCaret = () => {
    if (caret || caretBeforeNextLine) return;
    if (!line || pendingBreak) caretBeforeNextLine = true;
    else caret = { lineIndex, offset: line.content.length };
  };

  const isCaretAt = (node: Node, offset: number) =>
    caretPoint !== null && caretPoint.node === node && caretPoint.offset === offset;

  const readText = (text: Text) => {
    const data = text.data;
    for (let i = 0; i < data.length; i++) {
      if (isCaretAt(text, i)) markCaret();
      if (data[i] === '\n') lineBreak();
      else currentLine().content += data[i];
    }
    if (isCaretAt(text, data.length)) markCaret();
  };

  const readChildren = (el: Node) => {
    const children = Array.from(el.childNodes);
    children.forEach((child, i) => {
      if (isCaretAt(el, i)) markCaret();
      readNode(child);
    });
    if (isCaretAt(el, children.length)) markCaret();
  };

  const readNode = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      readText(node as Text);
      return;
    }
    if (!(node instanceof HTMLElement)) return;
    if (node.tagName === 'BR') {
      lineBreak();
      return;
    }
    if (!BLOCK_TAGS.has(node.tagName)) {
      readChildren(node);
      return;
    }

    const key = node.classList.contains('editor-line') ? readKeyAttr(node, LINE_ATTR) : null;
    // A block nested at the very start of a line (e.g. <div><div>text</div></div>) is that line
    if (line && !pendingBreak && line.content === '') line.key ??= key;
    else openLine(key);
    readChildren(node);
    closeBlock();
  };

  const children = Array.from(editor.childNodes);
  children.forEach((child, i) => {
    if (isCaretAt(editor, i)) markCaret();
    if (child instanceof HTMLElement && child.hasAttribute(SEP_ATTR)) return;
    if (child instanceof HTMLElement && child.classList.contains('editor-part')) {
      openPart(readKeyAttr(child, PART_ATTR));
      readChildren(child);
      closeBlock();
      return;
    }
    readNode(child);
  });
  if (isCaretAt(editor, children.length)) markCaret();
  closeBlock();

  return { parts, caret };
}

/**
 * Matches lines read from the DOM to the current state by their
 * `data-line-key`, so a line keeps its identity, and a manually-set line its
 * type, when lines are inserted or removed above it. The browser clones a
 * line's key when Enter splits it: only the first line with a key keeps it.
 * Every other line gets a fresh key, and the type of every line that wasn't
 * set manually is detected from its content.
 */
function toEditorParts(domParts: DomPart[], currentParts: IEditorPart[]): IEditorPart[] {
  const linesByKey = new Map<number, IEditorLine>();
  for (const p of currentParts) {
    for (const l of p.lines) linesByKey.set(l.key, l);
  }
  const partsByKey = new Map(currentParts.map((p) => [p.key, p]));
  const claimedLineKeys = new Set<number>();
  const claimedPartKeys = new Set<number>();

  const claim = <T>(key: number | null, byKey: Map<number, T>, claimed: Set<number>) => {
    if (key === null || claimed.has(key)) return undefined;
    const found = byKey.get(key);
    if (found) claimed.add(key);
    return found;
  };

  const toEditorLine = (domLine: DomLine): IEditorLine => {
    const existing = claim(domLine.key, linesByKey, claimedLineKeys);
    if (existing?.manuallySet) return { ...existing, content: domLine.content };
    return {
      key: existing?.key ?? nextLineKey(),
      content: domLine.content,
      type: detectLineType(domLine.content),
      manuallySet: false,
    };
  };

  const result = domParts.map((domPart): IEditorPart => {
    const existing = claim(domPart.key, partsByKey, claimedPartKeys);
    const lines = domPart.lines.map(toEditorLine);
    return {
      key: existing?.key ?? nextPartKey(),
      name: existing?.name,
      acronym: existing?.acronym,
      lines: lines.length > 0 ? lines : [createEmptyLine()],
    };
  });

  return result.length > 0 ? result : [{ key: nextPartKey(), lines: [createEmptyLine()] }];
}

/** Parses the contentEditable DOM back into parts, and locates `caretPoint` in them. */
export function parseEditorDOM(
  editor: HTMLDivElement,
  currentParts: IEditorPart[],
  caretPoint: DomPoint | null = null,
): { parts: IEditorPart[]; caret: EditorCaret | null } {
  const read = readEditorDOM(editor, caretPoint);
  return { parts: toEditorParts(read.parts, currentParts), caret: read.caret };
}

/**
 * Whether the DOM has exactly the structure `renderEditorDOM` produces for
 * `parts`: a separator before each part, and one plain text node (or a `<br>`
 * when empty) per line. Line keys and classes are not compared, as
 * `syncLineAttributes` fixes them in place.
 */
export function isEditorDOMCanonical(editor: HTMLElement, parts: IEditorPart[]): boolean {
  const nodes = editor.childNodes;
  if (nodes.length !== parts.length * 2) return false;

  return parts.every((part, pi) => {
    const sep = nodes[pi * 2];
    const partEl = nodes[pi * 2 + 1];
    if (!(sep instanceof HTMLElement) || sep.getAttribute(SEP_ATTR) !== String(part.key)) {
      return false;
    }
    if (
      !(partEl instanceof HTMLElement) ||
      !partEl.classList.contains('editor-part') ||
      partEl.getAttribute(PART_ATTR) !== String(part.key) ||
      partEl.childNodes.length !== part.lines.length
    ) {
      return false;
    }
    return part.lines.every((line, li) => isCanonicalLine(partEl.childNodes[li], line.content));
  });
}

function isCanonicalLine(node: Node, content: string): boolean {
  if (!(node instanceof HTMLElement) || node.tagName !== 'DIV') return false;
  if (!node.classList.contains('editor-line') || node.childNodes.length !== 1) return false;
  const only = node.firstChild!;
  if (content === '') return only instanceof HTMLElement && only.tagName === 'BR';
  return only.nodeType === Node.TEXT_NODE && (only as Text).data === content;
}

/** Sets each line's key and type class in place. Expects a canonical DOM. */
export function syncLineAttributes(editor: HTMLElement, parts: IEditorPart[]): void {
  const partEls = editor.querySelectorAll<HTMLElement>(':scope > .editor-part');
  parts.forEach((part, pi) => {
    const lineEls = partEls[pi]?.children;
    if (!lineEls) return;
    part.lines.forEach((line, li) => {
      const el = lineEls[li];
      if (!el) return;
      const key = String(line.key);
      if (el.getAttribute(LINE_ATTR) !== key) el.setAttribute(LINE_ATTR, key);
      const className = lineClassName(line.type);
      if (el.className !== className) el.className = className;
    });
  });
}

/** Returns the `.editor-line` element containing `node`, if any. */
export function findLineElement(editor: HTMLElement, node: Node | null): HTMLElement | null {
  let current = node;
  while (current && current !== editor) {
    if (current instanceof HTMLElement && current.classList.contains('editor-line')) return current;
    current = current.parentNode;
  }
  return null;
}

/** Converts a DOM point inside `lineEl` to a text offset within the line. */
export function textOffsetInLine(lineEl: HTMLElement, node: Node, offset: number): number {
  if (!lineEl.contains(node)) return (lineEl.textContent ?? '').length;
  const range = document.createRange();
  range.selectNodeContents(lineEl);
  range.setEnd(node, offset);
  return range.toString().length;
}

/**
 * Renders the editor DOM from state data.
 */
export function renderEditorDOM(
  editor: HTMLDivElement,
  data: IEditorPart[],
  caret: EditorCaret | null,
  restoreCursorFn: (el: HTMLDivElement, lineIndex: number, offset: number) => void,
): void {
  editor.innerHTML = '';

  for (let pi = 0; pi < data.length; pi++) {
    const part = data[pi];

    const sep = document.createElement('div');
    sep.setAttribute(SEP_ATTR, String(part.key));
    sep.contentEditable = 'false';
    sep.className = 'editor-separator';
    sep.style.height = '28px';
    sep.style.userSelect = 'none';
    editor.appendChild(sep);

    const partDiv = document.createElement('div');
    partDiv.setAttribute(PART_ATTR, String(part.key));
    partDiv.className = 'editor-part';

    for (const line of part.lines) {
      const d = document.createElement('div');
      d.className = lineClassName(line.type);
      d.setAttribute(LINE_ATTR, String(line.key));
      if (line.content) d.textContent = line.content;
      else d.innerHTML = '<br>';
      partDiv.appendChild(d);
    }
    editor.appendChild(partDiv);
  }

  if (data.length === 0) {
    const partDiv = document.createElement('div');
    partDiv.setAttribute(PART_ATTR, '0');
    partDiv.className = 'editor-part';
    const d = document.createElement('div');
    d.className = 'editor-line';
    d.setAttribute(LINE_ATTR, String(nextLineKey()));
    d.innerHTML = '<br>';
    partDiv.appendChild(d);
    editor.appendChild(partDiv);
  }

  if (caret && (document.activeElement === editor || editor.contains(document.activeElement))) {
    restoreCursorFn(editor, caret.lineIndex, caret.offset);
  }
}
