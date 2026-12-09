import {
  DomPoint,
  EditorCaret,
  IEditorPart,
  LINE_ATTR,
  SEP_ATTR,
  findLineElement,
  nextLineKey,
  textOffsetInLine,
} from '@/lib/song-editor-utils';

// Edits the song editor makes to its rendered DOM itself, where the browser's
// default behaviour would be wrong. They expect the DOM `renderEditorDOM`
// produces; the editor parses the DOM back into state afterwards.

export function selectionStart(editor: HTMLElement): DomPoint | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  if (!editor.contains(range.startContainer)) return null;
  return { node: range.startContainer, offset: range.startOffset };
}

/** The selected range, when the selection is inside the editor and not collapsed. */
export function selectedRange(editor: HTMLElement): Range | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed || !editor.contains(sel.anchorNode)) {
    return null;
  }
  return sel.getRangeAt(0);
}

export function placeCaret(node: Node, offset: number) {
  const sel = window.getSelection();
  if (!sel) return;
  const range = document.createRange();
  range.setStart(node, offset);
  range.collapse(true);
  sel.removeAllRanges();
  sel.addRange(range);
}

export function placeCaretAtLineStart(lineEl: Element) {
  const first = lineEl.firstChild;
  placeCaret(first?.nodeType === Node.TEXT_NODE ? first : lineEl, 0);
}

export function placeCaretAtLineEnd(lineEl: Element) {
  const last = lineEl.lastChild;
  if (last?.nodeType === Node.TEXT_NODE) placeCaret(last, (last as Text).length);
  else placeCaret(lineEl, lineEl.childNodes.length);
}

function setLineText(lineEl: Element, text: string) {
  if (text) lineEl.textContent = text;
  else lineEl.innerHTML = '<br>';
}

function createLine(className: string, key: string, text: string): HTMLElement {
  const line = document.createElement('div');
  line.className = className;
  line.setAttribute(LINE_ATTR, key);
  setLineText(line, text);
  return line;
}

/**
 * Converts a DOM point to a line index and text offset. A point between lines
 * (e.g. Ctrl+A puts the selection at the editor's edges) moves to the start of
 * the next line when it starts a range, or to the end of the previous line
 * when it ends one.
 */
export function editorPosition(
  editor: HTMLElement,
  node: Node,
  offset: number,
  edge: 'start' | 'end',
): EditorCaret | null {
  if (!editor.contains(node)) return null;
  const lineEls = Array.from(editor.querySelectorAll<HTMLElement>('.editor-line'));
  const lineEl = findLineElement(editor, node);
  if (lineEl) {
    const lineIndex = lineEls.indexOf(lineEl);
    return lineIndex < 0 ? null : { lineIndex, offset: textOffsetInLine(lineEl, node, offset) };
  }

  const comparePoint = (el: HTMLElement) => {
    const lineRange = document.createRange();
    lineRange.selectNodeContents(el);
    return lineRange.comparePoint(node, offset);
  };
  if (edge === 'start') {
    const lineIndex = lineEls.findIndex((el) => comparePoint(el) <= 0);
    return lineIndex < 0 ? null : { lineIndex, offset: 0 };
  }
  for (let lineIndex = lineEls.length - 1; lineIndex >= 0; lineIndex--) {
    if (comparePoint(lineEls[lineIndex]) >= 0) {
      return { lineIndex, offset: (lineEls[lineIndex].textContent ?? '').length };
    }
  }
  return null;
}

export function rangePositions(
  editor: HTMLElement,
  range: AbstractRange,
): { start: EditorCaret; end: EditorCaret } | null {
  const start = editorPosition(editor, range.startContainer, range.startOffset, 'start');
  const end = editorPosition(editor, range.endContainer, range.endOffset, 'end');
  return start && end ? { start, end } : null;
}

/**
 * Splits a lyrics line and the chords line above it at the same column, so
 * the chords stay above their syllables, and puts the caret at the start of
 * the new lyrics line. The original lines keep their keys (and any
 * manually-set type); the new ones get fresh keys, so their types are detected.
 * Changes nothing and returns false when either line has nothing after the column.
 */
export function splitChordsAndLyrics(
  chordsLineEl: Element,
  lyricsLineEl: Element,
  column: number,
): boolean {
  const chordsText = chordsLineEl.textContent ?? '';
  const lyricsText = lyricsLineEl.textContent ?? '';
  const chordsAfter = chordsText.slice(column);
  const lyricsAfter = lyricsText.slice(column);
  if (lyricsAfter.trim() === '' || chordsAfter.trim() === '') return false;

  setLineText(chordsLineEl, chordsText.slice(0, column));
  setLineText(lyricsLineEl, lyricsText.slice(0, column));
  const newChordsLine = createLine(chordsLineEl.className, String(nextLineKey()), chordsAfter);
  const newLyricsLine = createLine(lyricsLineEl.className, String(nextLineKey()), lyricsAfter);
  lyricsLineEl.after(newChordsLine, newLyricsLine);
  placeCaretAtLineStart(newLyricsLine);
  return true;
}

/**
 * Moves the lines of the part to the end of the previous one, removing the
 * part and its separator, and puts the caret where the part started.
 * Returns false when there is no previous part.
 */
export function mergeIntoPreviousPart(partEl: Element): boolean {
  const separator = partEl.previousElementSibling;
  const previous = separator?.previousElementSibling;
  if (!separator?.hasAttribute(SEP_ATTR) || !previous?.classList.contains('editor-part')) {
    return false;
  }
  const firstLine = partEl.firstElementChild;
  previous.append(...Array.from(partEl.children));
  separator.remove();
  partEl.remove();
  if (firstLine) placeCaretAtLineStart(firstLine);
  return true;
}

/**
 * Moves the lines of the next part to the end of this one, removing the next
 * part and its separator. Returns false when there is no next part.
 */
export function mergeNextPartInto(partEl: Element): boolean {
  const separator = partEl.nextElementSibling;
  const next = separator?.nextElementSibling;
  if (!separator?.hasAttribute(SEP_ATTR) || !next?.classList.contains('editor-part')) {
    return false;
  }
  partEl.append(...Array.from(next.children));
  separator.remove();
  next.remove();
  return true;
}

/** Indexes, among all lines, of the chord lines that `range` touches. */
export function chordLineIndexesInRange(
  editor: HTMLElement,
  parts: IEditorPart[],
  range: Range,
): Set<number> {
  const lines = parts.flatMap((p) => p.lines);
  const indexes = new Set<number>();
  editor.querySelectorAll('.editor-line').forEach((lineEl, i) => {
    if (lines[i]?.type !== 'chords') return;
    const lineRange = document.createRange();
    lineRange.selectNode(lineEl);
    const startsBeforeLineEnds = range.compareBoundaryPoints(Range.END_TO_START, lineRange) <= 0;
    const endsAfterLineStarts = range.compareBoundaryPoints(Range.START_TO_END, lineRange) >= 0;
    if (startsBeforeLineEnds && endsAfterLineStarts) indexes.add(i);
  });
  return indexes;
}
