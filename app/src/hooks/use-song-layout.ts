import { useMemo } from 'react';
import { songLayout, SongLayoutBlock } from '@/lib/song-layout';
import { IScheduleItem, IScheduleSong } from '@/types';

/** The song layout of a schedule item, or no blocks when it is not a song. */
export function useSongLayout(item?: IScheduleItem): SongLayoutBlock[] {
  return useMemo(() => (item?.type === 'song' ? songLayout(item as IScheduleSong) : []), [item]);
}
