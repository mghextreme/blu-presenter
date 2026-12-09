import Dexie, { Table } from 'dexie';

export interface LocalMediaFileRow {
  key: string;
  handle: FileSystemFileHandle;
  fileName: string;
  mimeType: string;
}

export class LocalMediaDatabase extends Dexie {
  files!: Table<LocalMediaFileRow, string>;

  constructor() {
    super('blu-presenter-local-media');
    this.version(1).stores({
      files: 'key',
    });
  }
}

/** jsdom tests have no IndexedDB and are expected to mock this module. */
export const localMediaDb = new LocalMediaDatabase();
