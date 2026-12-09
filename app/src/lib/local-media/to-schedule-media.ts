import { IScheduleMedia, ISlideMediaContent } from '@/types';
import { mediaKindOf } from './media-kind';

export function toScheduleMedia(item: {
  mediaKey: string;
  fileName: string;
  mimeType: string;
  title?: string;
}): IScheduleMedia {
  return {
    id: Date.now(),
    type: 'media',
    title: item.title || item.fileName,
    mediaKey: item.mediaKey,
    fileName: item.fileName,
    mimeType: item.mimeType,
    slides: [
      {
        content: [
          {
            type: 'media',
            mediaKey: item.mediaKey,
            kind: mediaKindOf(item.mimeType),
          } as ISlideMediaContent,
        ],
      },
    ],
  };
}
