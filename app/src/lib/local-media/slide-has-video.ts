import { ISlide, ISlideMediaContent } from '@/types';

export function slideHasVideo(slide: ISlide | undefined): boolean {
  return (slide?.content ?? []).some(
    (c) => c.type === 'media' && (c as ISlideMediaContent).kind === 'video',
  );
}
