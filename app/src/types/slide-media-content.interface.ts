import { ISlideContent } from './slide-content.interface';
import { MediaKind } from './media-kind.type';

export interface ISlideMediaContent extends ISlideContent {
  type: 'media';
  mediaKey: string;
  kind: MediaKind;
}
