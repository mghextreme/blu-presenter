import {
  forwardRef,
  useCallback,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { cn } from '@/lib/utils';
import { transposeLine, transposeChordToken } from '@/lib/songs';
import { SongPartLineType } from '@/types';
import { SongSchema } from '@/types/schemas/song.schema';
import { SongEditorSeparator } from '@/components/app/songs/song-editor-separator';
import { SongEditorGutter } from '@/components/app/songs/song-editor-gutter';
import { SongEditorTransposeControls } from '@/components/app/songs/song-editor-transpose-controls';
import {
  IEditorPart,
  EditorCaret,
  LINE_ATTR,
  blocksToEditorParts,
  splitAtDoubleEmpty,
  hasDoubleEmptyLine,
  parseEditorDOM,
  isEditorDOMCanonical,
  syncLineAttributes,
  findLineElement,
  textOffsetInLine,
  renderEditorDOM as renderEditorDOMUtil,
} from '@/lib/song-editor-utils';
import {
  chordLineIndexes,
  cycleLineTypeAt,
  duplicatePart,
  prefersFlats,
  removePart,
  renamePart,
  setPartAcronym,
  transformLines,
  cutRange,
  deleteRange,
  insertParts,
} from '@/lib/song-editor-actions';
import {
  ClipboardPart,
  copyParts,
  readClipboard,
  writeClipboard,
} from '@/lib/song-editor-clipboard';
import {
  chordLineIndexesInRange,
  mergeIntoPreviousPart,
  mergeNextPartInto,
  placeCaretAtLineEnd,
  placeCaretAtLineStart,
  rangePositions,
  selectedRange,
  selectionStart,
  splitChordsAndLyrics,
} from '@/lib/song-editor-dom-edits';
import { useCursorManagement, restoreCursorOnElement } from '@/hooks/useCursorManagement';
import { useSongEditorFormSync } from '@/hooks/use-song-editor-form-sync';
import { useSongEditorOverlays } from '@/hooks/use-song-editor-overlays';
import { useCursorFocusReport } from '@/hooks/use-cursor-focus-report';

interface SongEditorProps {
  form: UseFormReturn<z.infer<typeof SongSchema>>;
  onCursorFocus?: (blockIndex: number, lineIndex: number) => void;
}

export interface SongEditorHandle {
  loadBlocks: (blocks: z.infer<typeof SongSchema>['blocks']) => void;
}

export const SongEditor = forwardRef<SongEditorHandle, SongEditorProps>(function SongEditor(
  { form, onCursorFocus },
  ref,
) {
  const { t } = useTranslation('songs');
  const [parts, setParts] = useState<IEditorPart[]>(() =>
    blocksToEditorParts(form.getValues('blocks') ?? []),
  );
  const partsRef = useRef(parts);
  partsRef.current = parts;

  const editorRef = useRef<HTMLDivElement>(null);
  const isRendering = useRef(false);
  const isComposing = useRef(false);

  const { saveCursor, saveSelection, restoreSelection } = useCursorManagement(editorRef);
  const { sync: syncToForm, flush: flushFormSync } = useSongEditorFormSync(form);
  const { separators, gutterLines, updateOverlays } = useSongEditorOverlays(editorRef, partsRef);
  useCursorFocusReport(editorRef, onCursorFocus);

  const commitParts = (updated: IEditorPart[]) => {
    partsRef.current = updated;
    setParts(updated);
    syncToForm(updated);
  };

  // ─── Render DOM from state ────────────────────────────────────

  const renderEditorDOM = useCallback(
    (data: IEditorPart[], caret: EditorCaret | null = saveCursor()) => {
      const editor = editorRef.current;
      if (!editor) return;
      isRendering.current = true;
      renderEditorDOMUtil(editor, data, caret, restoreCursorOnElement);
      isRendering.current = false;
    },
    [saveCursor],
  );

  /** Commits parts changed outside the editor (buttons, part actions) and renders them. */
  const commitAndRender = (updated: IEditorPart[], afterRender?: () => void) => {
    commitParts(updated);
    requestAnimationFrame(() => {
      renderEditorDOM(updated);
      updateOverlays();
      afterRender?.();
    });
  };

  const hasRendered = useRef(false);
  useEffect(() => {
    if (!hasRendered.current && editorRef.current) {
      hasRendered.current = true;
      renderEditorDOM(parts);
    }
  }, [parts, renderEditorDOM]);

  useImperativeHandle(
    ref,
    () => ({
      loadBlocks: (blocks) => {
        const newParts = blocksToEditorParts(blocks);
        setParts(newParts);
        renderEditorDOM(newParts);
      },
    }),
    [renderEditorDOM],
  );

  // ─── Editing ──────────────────────────────────────────────────

  /**
   * Reads what the browser's edit left in the DOM back into state. Browsers
   * wrap moved or retyped text in inline styles (e.g. a lyrics line merged
   * into a chords line keeps its bold blue span), and some edits drop
   * separators or add `\n` to a line, so whenever the DOM no longer has the
   * rendered structure it is rendered again from state.
   */
  const handleInput = () => {
    const editor = editorRef.current;
    if (!editor || isRendering.current || isComposing.current) return;

    const { parts: parsed, caret } = parseEditorDOM(
      editor,
      partsRef.current,
      selectionStart(editor),
    );

    if (hasDoubleEmptyLine(parsed)) {
      const split = splitAtDoubleEmpty(parsed);
      commitParts(split);
      // The caret was on the second blank line, which the split removes
      renderEditorDOM(split, caret && { lineIndex: Math.max(0, caret.lineIndex - 1), offset: 0 });
    } else {
      commitParts(parsed);
      if (isEditorDOMCanonical(editor, parsed)) syncLineAttributes(editor, parsed);
      else renderEditorDOM(parsed, caret);
    }

    updateOverlays();
  };

  // ─── Clipboard and drop ───────────────────────────────────────

  const selectedPositions = () => {
    const editor = editorRef.current;
    const range = editor && selectedRange(editor);
    return range ? rangePositions(editor, range) : null;
  };

  const handleCopy = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const positions = selectedPositions();
    if (!positions) return;
    e.preventDefault();
    writeClipboard(e.clipboardData, copyParts(partsRef.current, positions.start, positions.end));
  };

  const handleCut = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const positions = selectedPositions();
    if (!positions) return;
    e.preventDefault();
    writeClipboard(e.clipboardData, copyParts(partsRef.current, positions.start, positions.end));
    const { parts: remaining, caret } = cutRange(partsRef.current, positions.start, positions.end);
    commitParts(remaining);
    renderEditorDOM(remaining, caret);
    updateOverlays();
  };

  /** Replaces `range` with the pasted parts, in state, then renders them. */
  const pasteParts = (range: AbstractRange, pasted: ClipboardPart[]) => {
    const editor = editorRef.current;
    const positions = editor && rangePositions(editor, range);
    if (!positions) return;
    const remaining = deleteRange(partsRef.current, positions.start, positions.end);
    const { parts: updated, caret } = insertParts(remaining, positions.start, pasted);
    commitParts(updated);
    renderEditorDOM(updated, caret);
    // Pasted blank lines may end a part, as if typed
    handleInput();
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    pasteParts(sel.getRangeAt(0), readClipboard(e.clipboardData));
  };

  // Formatting shortcuts (Ctrl+B…) would add inline styles that contradict the
  // line types, and dropped content may carry HTML: drop it like a paste instead.
  const handleBeforeInput = useEffectEvent((e: InputEvent) => {
    if (e.inputType.startsWith('format')) {
      e.preventDefault();
      return;
    }
    if (e.inputType !== 'insertFromDrop') return;
    e.preventDefault();
    const target = e.getTargetRanges()[0];
    if (target && e.dataTransfer) pasteParts(target, readClipboard(e.dataTransfer));
  });

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const listener = (e: InputEvent) => handleBeforeInput(e);
    editor.addEventListener('beforeinput', listener);
    return () => editor.removeEventListener('beforeinput', listener);
  }, []);

  const lineTypeOf = (lineEl: Element): SongPartLineType | undefined => {
    const key = lineEl.getAttribute(LINE_ATTR);
    return partsRef.current.flatMap((p) => p.lines).find((l) => String(l.key) === key)?.type;
  };

  /**
   * Arrows keep the caret inside the editor on the first and last lines, Enter
   * in a lyrics line splits the chords above it too, and Backspace/Delete at a
   * part's edge merge it with the neighbouring part.
   */
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const editor = editorRef.current;
    const sel = window.getSelection();
    if (!editor || !sel || sel.rangeCount === 0 || !sel.isCollapsed) return;
    const range = sel.getRangeAt(0);
    const lineEl = findLineElement(editor, range.startContainer);
    const partEl = lineEl?.closest('.editor-part');
    if (!lineEl || !partEl) return;
    const column = textOffsetInLine(lineEl, range.startContainer, range.startOffset);
    const allLines = editor.querySelectorAll('.editor-line');

    switch (e.key) {
      case 'ArrowUp':
        if (lineEl === allLines[0]) {
          e.preventDefault();
          placeCaretAtLineStart(lineEl);
        }
        return;
      case 'ArrowDown':
        if (lineEl === allLines[allLines.length - 1]) {
          e.preventDefault();
          placeCaretAtLineEnd(lineEl);
        }
        return;
      case 'Enter': {
        const chordsLineEl = lineEl.previousElementSibling;
        const splits =
          !e.shiftKey &&
          lineTypeOf(lineEl) === 'lyrics' &&
          !!chordsLineEl &&
          lineTypeOf(chordsLineEl) === 'chords' &&
          splitChordsAndLyrics(chordsLineEl, lineEl, column);
        if (!splits) return;
        break;
      }
      case 'Backspace':
        if (column !== 0 || lineEl !== partEl.firstElementChild) return;
        if (!mergeIntoPreviousPart(partEl)) return;
        break;
      case 'Delete':
        if (column !== (lineEl.textContent ?? '').length || lineEl !== partEl.lastElementChild) {
          return;
        }
        if (!mergeNextPartInto(partEl)) return;
        break;
      default:
        return;
    }

    e.preventDefault();
    handleInput();
  };

  // ─── Line types and part actions ──────────────────────────────

  const toggleLineType = (partIndex: number, lineIndex: number) => {
    const newParts = cycleLineTypeAt(partsRef.current, partIndex, lineIndex);
    commitParts(newParts);
    if (editorRef.current) syncLineAttributes(editorRef.current, newParts);
    updateOverlays();
  };

  // ─── Transpose / swap accidentals ─────────────────────────────

  const [showFlats, setShowFlats] = useState(() => prefersFlats(partsRef.current));

  /** Transforms the selected chord lines, or all of them when nothing is selected or `wholeSong`. */
  const applyToChordLines = (transform: (line: string) => string, wholeSong: boolean) => {
    const editor = editorRef.current;
    if (!editor) return;
    const range = wholeSong ? null : selectedRange(editor);
    const lineIndexes = range
      ? chordLineIndexesInRange(editor, partsRef.current, range)
      : chordLineIndexes(partsRef.current);
    if (lineIndexes.size === 0) return;

    const savedSelection = saveSelection();
    commitAndRender(transformLines(partsRef.current, lineIndexes, transform), () => {
      if (savedSelection) restoreSelection(savedSelection);
    });
  };

  const updateMusicalKey = (semitones: number, useFlats: boolean) => {
    const musicalKey = form.getValues('musicalKey');
    if (musicalKey) {
      form.setValue('musicalKey', transposeChordToken(musicalKey, semitones, useFlats), {
        shouldDirty: true,
      });
    }
  };

  const handleTranspose = (semitones: number) => {
    // Transposing a selected passage is usually a modulation, so the song keeps its key.
    const transposesWholeSong = !editorRef.current || !selectedRange(editorRef.current);
    applyToChordLines((line) => transposeLine(line, semitones, showFlats), transposesWholeSong);
    if (transposesWholeSong) updateMusicalKey(semitones, showFlats);
  };

  const handleSwapAccidentals = () => {
    const next = !showFlats;
    setShowFlats(next);
    applyToChordLines((line) => transposeLine(line, 0, next), true);
    updateMusicalKey(0, next);
  };

  // ─── Render ────────────────────────────────────────────────────

  const hasChords = useMemo(
    () => parts.some((p) => p.lines.some((l) => l.type === 'chords')),
    [parts],
  );

  return (
    <div className="flex flex-col gap-0">
      <div className="flex items-center gap-2 mb-1">
        <span className="text-sm font-medium leading-none">{t('input.parts')}</span>
        {hasChords && (
          <SongEditorTransposeControls
            showFlats={showFlats}
            onTranspose={handleTranspose}
            onSwapAccidentals={handleSwapAccidentals}
          />
        )}
      </div>
      <div className="flex items-stretch">
        <SongEditorGutter lines={gutterLines} onToggleLineType={toggleLineType} />

        <div className="flex-1 relative min-w-0">
          {separators.map((sep) => (
            <div
              key={`sep-${sep.key}`}
              className="absolute left-0 right-0 z-10 pointer-events-auto"
              style={{ top: sep.top }}
            >
              <SongEditorSeparator
                name={parts[sep.partIndex]?.name}
                acronym={parts[sep.partIndex]?.acronym}
                onNameChange={(name) =>
                  commitParts(renamePart(partsRef.current, sep.partIndex, name))
                }
                onAcronymChange={(acronym) =>
                  commitParts(setPartAcronym(partsRef.current, sep.partIndex, acronym))
                }
                onDuplicate={() => commitAndRender(duplicatePart(partsRef.current, sep.partIndex))}
                onRemove={() => commitAndRender(removePart(partsRef.current, sep.partIndex))}
                showRemove={parts.length > 1}
              />
            </div>
          ))}

          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            spellCheck={false}
            className={cn(
              'font-source-code-pro text-sm leading-6 outline-none whitespace-pre overflow-x-auto',
              'px-3 py-2',
              'border border-l-0 border-input rounded-r-md shadow-xs dark:bg-input/30',
              'focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-[3px]',
              '[&_.editor-line]:min-h-[1.5rem] [&_.editor-line]:whitespace-pre',
              '[&_.editor-separator]:cursor-default',
            )}
            onInput={handleInput}
            onKeyDown={handleKeyDown}
            onCopy={handleCopy}
            onCut={handleCut}
            onPaste={handlePaste}
            onBlur={flushFormSync}
            onCompositionStart={() => {
              isComposing.current = true;
            }}
            onCompositionEnd={() => {
              isComposing.current = false;
              handleInput();
            }}
          />
        </div>
      </div>
    </div>
  );
});
