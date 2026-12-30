import { cn } from '@/lib/utils';

/** `wide` for lists, viewers and two-column editors; `narrow` for single-column forms. */
export type PageWidth = 'wide' | 'narrow';

const pageMaxWidth: Record<PageWidth, string> = {
  wide: '[--page-width:64rem]',
  narrow: '[--page-width:42rem]',
};

/** The standard content column, for elements that must align with PageContent from the outside. */
export function pageColumn(width: PageWidth = 'wide') {
  return cn('page-column', pageMaxWidth[width]);
}
