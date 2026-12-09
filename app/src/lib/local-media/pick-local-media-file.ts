import { fileOpen, FileWithHandle } from 'browser-fs-access';

/** Resolves to undefined when the operator cancels the picker. */
export async function pickLocalMediaFile(): Promise<FileWithHandle | undefined> {
  try {
    return await fileOpen({
      mimeTypes: ['image/*', 'video/*'],
      id: 'blu-presenter-media',
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return undefined;
    throw error;
  }
}
