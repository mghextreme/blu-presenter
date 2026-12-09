import { RefObject, useCallback, useEffect, useState } from 'react';
import { GutterLine, IEditorPart, SEP_ATTR, SepPos } from '@/lib/song-editor-utils';

/**
 * Positions of the elements drawn over the editor: each part's separator
 * (name, acronym and actions) and each line's type button in the gutter.
 * They follow the editor's DOM, which changes on every edit and resize.
 */
export function useSongEditorOverlays(
  editorRef: RefObject<HTMLDivElement | null>,
  partsRef: RefObject<IEditorPart[]>,
) {
  const [separators, setSeparators] = useState<SepPos[]>([]);
  const [gutterLines, setGutterLines] = useState<GutterLine[]>([]);

  const updateOverlays = useCallback(() => {
    requestAnimationFrame(() => {
      const editor = editorRef.current;
      if (!editor) return;
      const editorTop = editor.getBoundingClientRect().top;
      const parts = partsRef.current;

      const seps: SepPos[] = [];
      for (const sepEl of Array.from(editor.querySelectorAll<HTMLElement>(`[${SEP_ATTR}]`))) {
        const key = sepEl.getAttribute(SEP_ATTR)!;
        const partIndex = parts.findIndex((p) => String(p.key) === key);
        if (partIndex < 0) continue;
        seps.push({
          key: Number(key),
          partIndex,
          top: sepEl.getBoundingClientRect().top - editorTop,
        });
      }
      setSeparators(seps);

      const lines: GutterLine[] = [];
      editor.querySelectorAll('.editor-part').forEach((partEl, partIndex) => {
        const part = parts[partIndex];
        if (!part) return;
        partEl.querySelectorAll('.editor-line').forEach((lineEl, lineIndex) => {
          const line = part.lines[lineIndex];
          if (!line) return;
          const rect = lineEl.getBoundingClientRect();
          lines.push({
            partIndex,
            lineIndex,
            line,
            top: rect.top - editorTop,
            height: rect.height,
          });
        });
      });
      setGutterLines(lines);
    });
  }, [editorRef, partsRef]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const mutationObserver = new MutationObserver(updateOverlays);
    mutationObserver.observe(editor, { childList: true, subtree: true, characterData: true });
    const resizeObserver = new ResizeObserver(updateOverlays);
    resizeObserver.observe(editor);
    updateOverlays();
    return () => {
      mutationObserver.disconnect();
      resizeObserver.disconnect();
    };
  }, [editorRef, updateOverlays]);

  return { separators, gutterLines, updateOverlays };
}
