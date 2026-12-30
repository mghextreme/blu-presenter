import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { useController } from '@/hooks/useController';
import { useSongLayout } from '@/hooks/use-song-layout';
import { useHorizontalSwipe } from '@/hooks/use-horizontal-swipe';
import { useElementResize } from '@/hooks/use-element-resize';
import { cn } from '@/lib/utils';
import { layoutBlockForSlide } from '@/lib/song-layout';
import { SlideSelector } from './slide-selector';
import { PreviewWindow } from './preview-window';
import { Controls } from './controls';
import { MediaControls } from './media-controls';

/** Share of the panel's height the preview and controls may take, so the slides keep the rest. */
const MAX_FIXED_SHARE = 2 / 3;

export function LivePanel() {
  const { t } = useTranslation('controller');

  const { mode, scheduleItem, selection, windows, next, previous } = useController((s) => ({
    mode: s.mode,
    scheduleItem: s.scheduleItem,
    selection: s.selection,
    windows: s.windows,
    next: s.next,
    previous: s.previous,
  }));
  const swipeHandlers = useHorizontalSwipe({ onSwipeLeft: next, onSwipeRight: previous });

  const layout = useSongLayout(scheduleItem);

  const panelRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);

  // Normally the preview and controls stay put while the slides scroll. When they are too tall for that
  // (a phone held sideways), the whole panel scrolls instead, with only the controls pinned on top.
  // The preview shrinks to fit the share left by the controls, so it rarely comes to that.
  const [pinsControlsOnly, setPinsControlsOnly] = useState(false);
  const [previewSpace, setPreviewSpace] = useState<number | undefined>();
  const updateLayout = () => {
    const panel = panelRef.current;
    const preview = previewRef.current;
    const controls = controlsRef.current;
    if (!panel || !preview || !controls) return;
    const fixedShare = panel.clientHeight * MAX_FIXED_SHARE;
    const previewMargin = parseFloat(getComputedStyle(preview).marginTop);
    setPreviewSpace(fixedShare - controls.offsetHeight - previewMargin);
    setPinsControlsOnly(preview.offsetHeight + controls.offsetHeight > fixedShare);
  };
  useElementResize(panelRef, updateLayout);
  useElementResize(previewRef, updateLayout);
  useElementResize(controlsRef, updateLayout);
  const contentWrapper = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<HTMLDivElement[]>([]);

  useEffect(() => {
    slideRefs.current = slideRefs.current.slice(0, scheduleItem?.slides?.length ?? 0);
  }, [scheduleItem]);

  useEffect(() => {
    const wrapper: HTMLElement | undefined = contentWrapper.current ?? undefined;

    // Follow the selected part when in parts mode, otherwise the selected slide
    const part: HTMLElement | undefined =
      wrapper?.querySelector<HTMLElement>('[data-part-selected="true"]') ?? undefined;
    const slide: HTMLElement | undefined = slideRefs.current[selection.slide ?? 0] ?? undefined;
    const target: HTMLElement | undefined = part ?? slide;

    if (!wrapper || !target) return;

    const scrollsWholePanel = getComputedStyle(wrapper).overflowY === 'visible';
    const scroller = scrollsWholePanel ? panelRef.current : wrapper;
    if (!scroller) return;
    const controls = controlsRef.current;
    const controlsPinnedOnTop =
      scrollsWholePanel && !!controls && getComputedStyle(controls).bottom === 'auto';
    const pinnedHeight = controlsPinnedOnTop ? controls.offsetHeight : 0;
    const targetTop = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    scroller.scrollTo({
      top: scroller.scrollTop + targetTop - pinnedHeight - 50,
      behavior: 'smooth',
    });
  }, [selection]);

  const [previewOpen, setPreviewOpen] = useState<boolean>(false);
  const closePreview = () => {
    setPreviewOpen(false);
  };

  return (
    <div
      id="live"
      ref={panelRef}
      className={cn('flex flex-col items-stretch h-full', pinsControlsOnly && 'overflow-y-auto')}
    >
      <div
        id="preview"
        ref={previewRef}
        className="m-3 mb-0 flex justify-stretch flex-0 touch-pan-y"
        {...swipeHandlers}
      >
        {!previewOpen && (
          <Button
            onClick={() => setPreviewOpen(true)}
            title={t('preview.openTitle')}
            className="flex-1"
          >
            {t('preview.open')}
          </Button>
        )}
        {previewOpen && (
          <PreviewWindow
            resizable
            availableHeight={previewSpace}
            closeWindow={closePreview}
            attachControllerMode={windows.length === 0}
          ></PreviewWindow>
        )}
      </div>
      <div
        ref={controlsRef}
        className={cn(
          'bg-background',
          pinsControlsOnly && 'sticky z-10 top-0 max-lg:top-auto max-lg:bottom-0',
        )}
      >
        <Controls></Controls>
        <MediaControls />
      </div>
      <div
        id="content"
        className={cn(
          // Below lg the preview and controls go under the slides, within reach of the thumb.
          'p-3 pt-0 max-lg:order-first max-lg:pt-3 max-lg:pb-0',
          pinsControlsOnly ? 'flex-none' : 'flex-1 overflow-y-auto',
        )}
        ref={contentWrapper}
      >
        {scheduleItem?.slides.map((s, ix) => (
          //@ts-expect-error // TODO look into ref usage here
          <div key={`${mode}-${ix}`} ref={(el: HTMLDivElement) => (slideRefs.current[ix] = el)}>
            <SlideSelector
              slide={s}
              layoutBlock={layoutBlockForSlide(layout, ix)}
              index={ix}
              selected={selection.slide == ix}
            ></SlideSelector>
          </div>
        ))}
      </div>
    </div>
  );
}
