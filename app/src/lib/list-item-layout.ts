/*
 * Class names for a list item's CardHeader parts. The text and the badges/actions share a line only
 * while the text keeps at least 16rem; otherwise the badges/actions wrap to a line of their own.
 * The grow ratio gives a shared line's spare room to the text, while a wrapped badges/actions line
 * still stretches to the full width.
 */
export const listItemHeaderClassName = 'flex-row flex-wrap items-center gap-x-4 gap-y-2';
export const listItemTextClassName = 'w-auto min-w-0 basis-64 grow-[9999]';
export const listItemActionsClassName = 'w-auto min-w-0 grow';
