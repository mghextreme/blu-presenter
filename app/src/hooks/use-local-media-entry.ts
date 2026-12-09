import { useEffect } from 'react';
import { LocalMediaEntry, useLocalMedia } from '@/lib/local-media/local-media.store';

/** Starts resolving `key` and returns its current state. */
export function useLocalMediaEntry(key: string | undefined): LocalMediaEntry | undefined {
  const entry = useLocalMedia((state) => (key ? state.entries[key] : undefined));
  const resolve = useLocalMedia((state) => state.resolve);

  useEffect(() => {
    if (key) void resolve(key);
  }, [key, resolve]);

  return entry;
}
