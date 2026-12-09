import { IScheduleItem } from './schedule-item.interface';

/** A file on the operator's disk. Only `mediaKey` identifies it; the file itself is never uploaded. */
export interface IScheduleMedia extends IScheduleItem {
  type: 'media';
  mediaKey: string;
  fileName: string;
  mimeType: string;
}
