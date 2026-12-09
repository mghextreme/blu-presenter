import { create } from 'zustand';
import type { FileWithHandle } from 'browser-fs-access';
import { localMediaDb } from './db';

export type LocalMediaStatus = 'loading' | 'ready' | 'needs-permission' | 'missing';

export interface LocalMediaEntry {
  status: LocalMediaStatus;
  url?: string;
}

type ReadPermissionDescriptor = { mode: 'read' };

/** Chromium implements these, but TypeScript's DOM typings do not declare them yet. */
type PermissionedFileHandle = FileSystemFileHandle & {
  queryPermission?: (descriptor: ReadPermissionDescriptor) => Promise<PermissionState>;
  requestPermission?: (descriptor: ReadPermissionDescriptor) => Promise<PermissionState>;
};

interface LocalMediaState {
  entries: Record<string, LocalMediaEntry>;
  /** Makes the file stored under `key` playable if read permission is already granted. */
  resolve: (key: string) => Promise<void>;
  /** Asks for read permission. Browsers only show the prompt during a user gesture. */
  allow: (key: string) => Promise<void>;
  /** Stores a picked file under `key` (a new one when omitted) and returns the key. */
  register: (file: FileWithHandle, key?: string) => Promise<string>;
}

const READ: ReadPermissionDescriptor = { mode: 'read' };

export const useLocalMedia = create<LocalMediaState>()((set, get) => {
  const pendingResolves = new Map<string, Promise<void>>();

  const setEntry = (key: string, entry: LocalMediaEntry) => {
    const previousUrl = get().entries[key]?.url;
    if (previousUrl && previousUrl !== entry.url) URL.revokeObjectURL(previousUrl);
    set((state) => ({ entries: { ...state.entries, [key]: entry } }));
  };

  const loadFile = async (key: string, handle: FileSystemFileHandle) => {
    try {
      const file = await handle.getFile();
      setEntry(key, { status: 'ready', url: URL.createObjectURL(file) });
    } catch {
      setEntry(key, { status: 'missing' });
    }
  };

  const loadFromDatabase = async (key: string) => {
    const row = await localMediaDb.files.get(key);
    if (!row) {
      setEntry(key, { status: 'missing' });
      return;
    }

    const handle = row.handle as PermissionedFileHandle;
    const permission = (await handle.queryPermission?.(READ)) ?? 'granted';
    if (permission === 'granted') {
      await loadFile(key, handle);
    } else {
      setEntry(key, { status: 'needs-permission' });
    }
  };

  return {
    entries: {},

    resolve: (key) => {
      const status = get().entries[key]?.status;
      if (status === 'ready') return Promise.resolve();

      const pending = pendingResolves.get(key);
      if (pending) return pending;

      if (status === undefined) setEntry(key, { status: 'loading' });
      const resolving = loadFromDatabase(key)
        .catch(() => setEntry(key, { status: 'missing' }))
        .finally(() => pendingResolves.delete(key));
      pendingResolves.set(key, resolving);
      return resolving;
    },

    allow: async (key) => {
      const row = await localMediaDb.files.get(key);
      if (!row) {
        setEntry(key, { status: 'missing' });
        return;
      }

      const handle = row.handle as PermissionedFileHandle;
      const permission = (await handle.requestPermission?.(READ)) ?? 'granted';
      if (permission === 'granted') await loadFile(key, handle);
    },

    register: async (file, key = crypto.randomUUID()) => {
      if (file.handle) {
        await localMediaDb.files.put({
          key,
          handle: file.handle,
          fileName: file.name,
          mimeType: file.type,
        });
      }
      setEntry(key, { status: 'ready', url: URL.createObjectURL(file) });
      return key;
    },
  };
});
