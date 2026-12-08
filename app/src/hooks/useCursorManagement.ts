import { RefObject } from 'react';
import {
  EditorCaret,
  SavedSelection,
  findLineElement,
  textOffsetInLine,
} from '@/lib/song-editor-utils';

/**
 * Cursor and selection management for the contentEditable song editor.
 * Returns pure functions (no hooks) that operate on the editor ref.
 * Positions are a line index among all lines plus a text offset in that line.
 */
export function useCursorManagement(editorRef: RefObject<HTMLDivElement | null>) {
  const locate = (editor: HTMLDivElement, node: Node | null, offset: number) => {
    const lineEl = findLineElement(editor, node);
    if (!lineEl || !node) return null;
    const lineIndex = Array.from(editor.querySelectorAll('.editor-line')).indexOf(lineEl);
    if (lineIndex < 0) return null;
    return { lineIndex, offset: textOffsetInLine(lineEl, node, offset) };
  };

  const saveCursor = (): EditorCaret | null => {
    const editor = editorRef.current;
    const sel = window.getSelection();
    if (!editor || !sel || sel.rangeCount === 0) return null;
    const range = sel.getRangeAt(0);
    return locate(editor, range.startContainer, range.startOffset);
  };

  const saveSelection = (): SavedSelection | null => {
    const editor = editorRef.current;
    const sel = window.getSelection();
    if (!editor || !sel || sel.rangeCount === 0) return null;
    const anchor = locate(editor, sel.anchorNode, sel.anchorOffset);
    const focus = locate(editor, sel.focusNode, sel.focusOffset);
    if (!anchor || !focus) return null;
    return {
      anchorIdx: anchor.lineIndex,
      anchorOffset: anchor.offset,
      focusIdx: focus.lineIndex,
      focusOffset: focus.offset,
    };
  };

  const restoreSelection = (saved: SavedSelection) => {
    const editor = editorRef.current;
    const sel = window.getSelection();
    if (!editor || !sel) return;
    const anchor = pointInLine(editor, saved.anchorIdx, saved.anchorOffset);
    const focus = pointInLine(editor, saved.focusIdx, saved.focusOffset);
    if (!anchor || !focus) return;

    const r = document.createRange();
    r.setStart(anchor.node, anchor.offset);
    r.collapse(true);
    sel.removeAllRanges();
    sel.addRange(r);
    sel.extend(focus.node, focus.offset);
  };

  return { saveCursor, saveSelection, restoreSelection };
}

/** Expects each line to hold a single text node (or a `<br>` when empty), as rendered. */
function pointInLine(
  editor: HTMLDivElement,
  lineIndex: number,
  offset: number,
): { node: Node; offset: number } | null {
  const all = editor.querySelectorAll('.editor-line');
  const el = all[Math.max(0, Math.min(lineIndex, all.length - 1))];
  if (!el) return null;
  const text = el.firstChild;
  if (text && text.nodeType === Node.TEXT_NODE) {
    return { node: text, offset: Math.min(offset, (text as Text).length) };
  }
  return { node: el, offset: 0 };
}

/**
 * Restores cursor on a given editor element. Used both by the hook and by
 * renderEditorDOM (which doesn't have access to the ref).
 */
export function restoreCursorOnElement(editor: HTMLDivElement, lineIndex: number, offset: number) {
  const point = pointInLine(editor, lineIndex, offset);
  const sel = window.getSelection();
  if (!point || !sel) return;
  const r = document.createRange();
  r.setStart(point.node, point.offset);
  r.collapse(true);
  sel.removeAllRanges();
  sel.addRange(r);
}
