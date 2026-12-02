import { ReactNode, useEffect, useEffectEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ISong } from '@/types';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { PreviewWindow } from '@/components/controller/preview-window';
import { Controls } from '@/components/controller/controls';
import { useController } from '@/hooks/useController';
import { useServices } from '@/hooks/useServices';
import { partAtLine, songLayout } from '@/lib/song-layout';

interface SongPreviewProps {
  getSong: () => ISong | undefined;
  getLastFocusedBlock?: () => number;
  getLastFocusedLine?: () => number;
  children?: ReactNode;
}

export function SongPreview({
  getSong,
  getLastFocusedBlock,
  getLastFocusedLine,
  children,
}: Readonly<SongPreviewProps>) {
  const { t } = useTranslation('songs');

  const { setScheduleItem, setSelection } = useController((s) => ({
    setScheduleItem: s.setScheduleItem,
    setSelection: s.setSelection,
  }));

  const { songsService } = useServices();

  const [song, setSong] = useState<ISong>();
  const [startBlock, setStartBlock] = useState<number>(0);
  const [startLine, setStartLine] = useState<number>(0);

  const setupSlides = (open: boolean) => {
    if (open) {
      const s = getSong();
      if (!s) return;
      setSong(s);
      setStartBlock(getLastFocusedBlock?.() ?? 0);
      setStartLine(getLastFocusedLine?.() ?? 0);
    }
  };

  const showSongInPreview = useEffectEvent((song: ISong) => {
    const scheduleSong = songsService.toScheduleSong(song);
    scheduleSong.slides = scheduleSong.slides.slice(0, -1);
    setScheduleItem(scheduleSong);

    const layout = songLayout(song);
    const block = layout[Math.min(startBlock, layout.length - 1)];
    setSelection({
      slide: block?.slideIndex ?? 0,
      part: block ? partAtLine(block, startLine) : 0,
    });
  });

  useEffect(() => {
    if (song) showSongInPreview(song);
  }, [song]);

  return (
    <Dialog onOpenChange={setupSlides}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="xl:max-w-xl 2xl:max-w-2xl">
        <DialogTitle className="text-xl mb-2">
          {t('actions.preview')} - {song?.title}
        </DialogTitle>
        <div className="-mt-3 -mx-3">
          <div className="relative m-3 mb-0">
            <PreviewWindow attachControllerMode={true}></PreviewWindow>
          </div>
          <Controls showBlank={false} showLogo={false}></Controls>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{t('actions.close')}</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
