import { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { pageColumn, type PageWidth } from '@/lib/page-column';

interface PageContentProps {
  width?: PageWidth;
  className?: string;
  children?: ReactNode;
}

/** Standard content container: limits the width and centers it on wide screens. */
export function PageContent({ width = 'wide', className, children }: Readonly<PageContentProps>) {
  return <div className={cn(pageColumn(width), 'py-2 sm:py-8', className)}>{children}</div>;
}
