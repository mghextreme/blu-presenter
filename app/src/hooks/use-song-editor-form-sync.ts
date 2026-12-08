import { useCallback, useEffect, useRef } from 'react';
import { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { SongSchema } from '@/types/schemas/song.schema';
import { IEditorPart, editorPartsToBlocks } from '@/lib/song-editor-utils';

const SYNC_DELAY_MS = 300;

/**
 * Writes the editor's parts to the form's `blocks`, at most once every 300 ms
 * while typing. `flush` writes pending parts right away (call it on blur, so a
 * Save clicked right after typing sees them); unmounting flushes too.
 */
export function useSongEditorFormSync(form: UseFormReturn<z.infer<typeof SongSchema>>) {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRef = useRef<IEditorPart[] | null>(null);

  const flush = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = null;
    const pending = pendingRef.current;
    if (!pending) return;
    pendingRef.current = null;
    form.setValue('blocks', editorPartsToBlocks(pending));
  }, [form]);

  const sync = useCallback(
    (parts: IEditorPart[]) => {
      pendingRef.current = parts;
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(flush, SYNC_DELAY_MS);
    },
    [flush],
  );

  useEffect(() => flush, [flush]);

  return { sync, flush };
}
