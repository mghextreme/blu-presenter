import { ISlideComment } from './slide-comment.interface';
import { ISlideContent } from './slide-content.interface';

export interface ISlide {
  id?: string;
  index?: number;

  content?: ISlideContent[];
  comments?: ISlideComment[];
  isEmpty?: boolean;
}
