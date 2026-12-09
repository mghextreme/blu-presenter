import { MediaKind } from '@/types';

export function isSupportedMediaType(mimeType: string): boolean {
  return mimeType.startsWith('image/') || mimeType.startsWith('video/');
}

export function mediaKindOf(mimeType: string): MediaKind {
  return mimeType.startsWith('video/') ? 'video' : 'image';
}
