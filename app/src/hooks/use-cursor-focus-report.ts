import { RefObject, useEffect, useRef } from 'react';
import { findLineElement } from '@/lib/song-editor-utils';

/** Calls `onCursorFocus` whenever the caret moves to another part or line of the editor. */
export function useCursorFocusReport(
  editorRef: RefObject<HTMLDivElement | null>,
  onCursorFocus?: (blockIndex: number, lineIndex: number) => void,
) {
  const lastReported = useRef({ blockIndex: -1, lineIndex: -1 });

  useEffect(() => {
    if (!onCursorFocus) return;

    const report = () => {
      const editor = editorRef.current;
      const anchor = window.getSelection()?.anchorNode ?? null;
      if (!editor || !anchor || !editor.contains(anchor)) return;

      const lineEl = findLineElement(editor, anchor);
      const partEl = (lineEl ?? anchor.parentElement)?.closest('.editor-part');
      if (!partEl || !editor.contains(partEl)) return;

      const blockIndex = Array.from(editor.querySelectorAll('.editor-part')).indexOf(partEl);
      const lineIndex = lineEl
        ? Math.max(0, Array.from(partEl.querySelectorAll('.editor-line')).indexOf(lineEl))
        : 0;
      const last = lastReported.current;
      if (blockIndex < 0 || (last.blockIndex === blockIndex && last.lineIndex === lineIndex)) {
        return;
      }
      lastReported.current = { blockIndex, lineIndex };
      onCursorFocus(blockIndex, lineIndex);
    };

    document.addEventListener('selectionchange', report);
    return () => document.removeEventListener('selectionchange', report);
  }, [editorRef, onCursorFocus]);
}
