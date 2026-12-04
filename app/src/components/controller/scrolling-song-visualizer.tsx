import {
  forwardRef,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import {
  IScheduleItem,
  IScheduleSong,
  ITeleprompterThemeConfig,
  ITheme,
  TeleprompterTheme,
} from '@/types';
import { useController } from '@/hooks/useController';
import { useWindow } from '@/hooks/useWindow';
import { useSongLayout } from '@/hooks/use-song-layout';
import { Clock } from './clock';
import { formatSongMeta, renderSongPartLines } from '@/lib/songs';
import { layoutBlockForSlide, lyricsLinesBeforePart } from '@/lib/song-layout';
import { buildFontStyle } from '@/lib/style';
import { cn } from '@/lib/utils';

interface ScrollingSongVisualizerProps {
  theme?: ITheme;
}

interface DisplayedSong {
  scheduleSong?: IScheduleSong;
  nextUpTitle?: string;
}

function getNextUpTitle(
  schedule: IScheduleItem[] | undefined,
  scheduleItem: IScheduleItem | undefined,
): string | undefined {
  if (
    !schedule ||
    !scheduleItem ||
    scheduleItem.index === undefined ||
    scheduleItem.index >= schedule.length - 1
  ) {
    return undefined;
  }

  return schedule[scheduleItem.index + 1]?.title;
}

export const ScrollingSongVisualizer = forwardRef(
  ({ theme = TeleprompterTheme }: Readonly<ScrollingSongVisualizerProps>, ref) => {
    const { t } = useTranslation('controller');
    const { t: tSongs } = useTranslation('songs');

    const { mode, schedule, scheduleItem, selection, selectedSlide } = useController((s) => ({
      mode: s.mode,
      schedule: s.schedule,
      scheduleItem: s.scheduleItem,
      selection: s.selection,
      selectedSlide: s.selectedSlide,
    }));

    const { childWindow } = useWindow();

    const containerDiv = useRef<HTMLDivElement>(null);
    const wrapperDiv = useRef<HTMLDivElement>(null);

    const [fontSize, setFontSize] = useState<string>('8vh');
    const updateFontSize = () => {
      const w = containerDiv?.current?.clientWidth ?? 1280;
      const h = containerDiv?.current?.clientHeight ?? 720;

      const relW = w / 16;
      const relH = h / 9;
      const minRel = Math.min(relW, relH);

      setFontSize((minRel / 3).toFixed(2) + 'px');
    };

    // Keeps showing the last song when the schedule item is cleared.
    const [displayedSong, setDisplayedSong] = useState<DisplayedSong>(() => ({
      scheduleSong: scheduleItem as IScheduleSong | undefined,
      nextUpTitle: getNextUpTitle(schedule, scheduleItem),
    }));
    if (scheduleItem && scheduleItem !== displayedSong.scheduleSong) {
      setDisplayedSong({
        scheduleSong: scheduleItem as IScheduleSong,
        nextUpTitle: getNextUpTitle(schedule, scheduleItem),
      });
    }
    const { scheduleSong, nextUpTitle } = displayedSong;
    const songMeta = scheduleSong ? formatSongMeta(scheduleSong, tSongs) : null;
    const layout = useSongLayout(scheduleSong);

    useEffect(() => {
      updateFontSize();

      const targetWindow = childWindow ?? window;
      targetWindow.addEventListener('resize', updateFontSize);

      return () => {
        targetWindow.removeEventListener('resize', updateFontSize);
      };
    }, [childWindow]);

    const [yPxOffset, setYPxOffset] = useState<number>(0);
    const [yPartsPxOffset, setYPartsPxOffset] = useState<number>(0);
    const [selectedBlock, setSelectedBlock] = useState<number>(0);
    const updatePosition = () => {
      const wrapper: HTMLElement | undefined = wrapperDiv.current ?? undefined;

      const blocksLength = scheduleSong?.blocks?.length ?? -1;
      if (blocksLength < 0) return;

      let blockNumber = 0;
      if (selection.slide) {
        blockNumber = selection.slide;
        if (blockNumber < 0) {
          blockNumber = 0;
        } else if (blockNumber > blocksLength + 2) {
          blockNumber = blocksLength + 2;
        }
      }

      setSelectedBlock(blockNumber);
      const blockDiv = wrapperDiv.current?.children.item(blockNumber) as HTMLDivElement | undefined;

      if (!wrapper || !blockDiv) return;

      const deltaFromWrapper = blockDiv.offsetTop - wrapper.offsetTop;
      setYPxOffset(deltaFromWrapper);

      const layoutBlock = layoutBlockForSlide(layout, blockNumber);
      const lyricsLinesBefore =
        mode === 'part' && layoutBlock
          ? lyricsLinesBeforePart(layoutBlock, selection.part ?? 0)
          : 0;

      if (lyricsLinesBefore === 0) {
        setYPartsPxOffset(0);
        return;
      }

      let lyricsCounter = 0;
      for (const child of blockDiv.children.item(1)?.children ?? []) {
        if (child.classList.contains('lyrics')) {
          lyricsCounter += 1;
          if (lyricsCounter === lyricsLinesBefore) {
            const pChild = child as HTMLParagraphElement;
            setYPartsPxOffset(pChild.offsetTop + pChild.offsetHeight);
            return;
          }
        }
      }
    };
    const onPositionSourceChange = useEffectEvent(updatePosition);
    useEffect(() => onPositionSourceChange(), [selection, scheduleSong]);

    const update = () => {
      updateFontSize();
      if (scheduleItem) {
        updatePosition();
      }
      setTimeout(updatePosition, 100);
    };

    useImperativeHandle(ref, () => {
      return {
        update,
      };
    });

    const config = theme.config as ITeleprompterThemeConfig;
    const subtitleClassName = cn(
      'whitespace-pre-wrap pt-[.2em]',
      config?.title?.fontFamily ?? 'font-source-code-pro',
    );
    const subtitleStyle = buildFontStyle(config?.artist, {
      fontSize: 110,
      fontWeight: 700,
      color: config?.foregroundColor,
    });
    const isInvisible = useMemo(() => {
      return selectedSlide?.isEmpty === true && theme.config?.invisibleOnEmptyItems === true;
    }, [selectedSlide, theme.config?.invisibleOnEmptyItems]);

    return (
      <div
        className="relative w-full h-full overflow-hidden"
        ref={containerDiv as React.Ref<HTMLDivElement>}
        style={{
          fontSize: fontSize,
          backgroundColor: isInvisible ? 'transparent' : config?.backgroundColor,
        }}
      >
        {!isInvisible && (
          <div
            ref={wrapperDiv as React.Ref<HTMLDivElement>}
            className="w-full leading-[1.15em] px-[.5em] flex flex-col items-start text-left pointer-events-none transition-transform duration-[400ms]"
            style={{
              transform: `translateY(calc(1em - ${yPxOffset}px - ${yPartsPxOffset}px))`,
              transitionTimingFunction: 'cubic-bezier(0.65, 0, 0.35, 1)',
            }}
          >
            <div className="mb-[.6em]" key="title">
              <div
                className={cn(
                  'whitespace-pre-wrap',
                  config?.title?.fontFamily ?? 'font-source-code-pro',
                )}
                style={buildFontStyle(config?.title, {
                  fontSize: 110,
                  fontWeight: 700,
                  color: config?.foregroundColor,
                })}
              >
                {scheduleSong?.title}
              </div>
              <div className={subtitleClassName} style={subtitleStyle}>
                {scheduleSong?.artist}
              </div>
              {songMeta && (
                <div className={subtitleClassName} style={subtitleStyle}>
                  {songMeta}
                </div>
              )}
            </div>
            {scheduleSong &&
              scheduleSong.blocks?.map((block, blockIndex) => (
                <div
                  key={`block-${blockIndex}`}
                  className={
                    'relative flex mb-[.6em]' +
                    (blockIndex === selectedBlock - 1 ? '' : ' opacity-75 transform-[scale(0.95)]')
                  }
                >
                  <div className="w-[3em] flex flex-col justify-start items-center pr-[.5em] border-r-1 mr-[.5em]">
                    <span
                      className={cn(
                        'font-bold',
                        blockIndex === selectedBlock - 1 && 'text-yellow-500',
                      )}
                    >
                      {blockIndex + 1}
                    </span>
                    <span className="w-full pb-[.2em] border-b-1 mb-[.2em]"></span>
                    <span className="text-[0.85em] text-muted">{scheduleSong.blocks?.length}</span>
                  </div>
                  <div className="px-[.5em] leading-[1.6em] whitespace-pre-wrap">
                    {renderSongPartLines(block.lines, {
                      chordsClassName: config?.chords?.fontFamily ?? 'font-source-code-pro',
                      chordsStyle: buildFontStyle(config?.chords, {
                        fontSize: 100,
                        fontWeight: 700,
                        color: config?.chords?.color,
                      }),
                      lyricsClassName: config?.lyrics?.fontFamily ?? 'font-source-code-pro',
                      lyricsStyle: buildFontStyle(config?.lyrics, {
                        fontSize: 100,
                        fontWeight: 400,
                        color: config?.foregroundColor,
                      }),
                      commentsClassName: config?.comments?.fontFamily ?? 'font-source-code-pro',
                      commentsStyle: buildFontStyle(config?.comments, {
                        fontSize: 120,
                        fontWeight: 400,
                        color: config?.comments?.color,
                      }),
                    })}
                  </div>
                </div>
              ))}
            {nextUpTitle && (
              <div
                className={cn(
                  'flex mb-[.6em] mt-[2em]',
                  (scheduleSong?.blocks?.length ?? 0) + 1 !== selectedBlock &&
                    'opacity-75 transform-[scale(0.95)]',
                )}
                key="nextUp"
              >
                <div className="w-[3em] flex flex-col justify-start items-center pr-[.5em] border-r-1 mr-[.5em]"></div>
                <div className="px-[.5em] leading-[1.3em]">
                  <div
                    style={buildFontStyle(config?.artist, {
                      fontSize: 110,
                      fontWeight: 700,
                      color: config?.foregroundColor,
                    })}
                  >
                    {t('nextUp')}
                  </div>
                  <div
                    style={buildFontStyle(config?.title, {
                      fontSize: 110,
                      fontWeight: 700,
                      color: config?.foregroundColor,
                    })}
                  >
                    {nextUpTitle}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
        <div className="absolute bottom-0 right-0 left-0 z-50">
          <div className="flex justify-between items-end gap-x-2">
            {isInvisible && nextUpTitle && (
              <div
                className="flex flex-col items-start font-source-code-pro"
                style={{
                  ...buildFontStyle(config?.clock, {
                    fontSize: 100,
                    fontWeight: 400,
                    color: config?.foregroundColor,
                  }),
                }}
              >
                <div
                  className="pt-[.1em] px-[.8em]"
                  style={{
                    fontSize: '0.5em',
                    backgroundColor: config?.backgroundColor,
                  }}
                >
                  {t('nextUp')}
                </div>
                <div
                  className="py-[.2em] px-[.5em]"
                  style={{
                    backgroundColor: config?.backgroundColor,
                  }}
                >
                  {nextUpTitle}
                </div>
              </div>
            )}
            {config?.clock && config.clock.enabled && (
              <div
                className="ml-auto mr-0 py-[.2em] px-[.5em] flex-none"
                style={{
                  ...buildFontStyle(config?.clock, {
                    fontSize: 100,
                    fontWeight: 400,
                    color: config?.clock?.color ?? config?.foregroundColor,
                  }),
                  backgroundColor: config?.backgroundColor,
                }}
              >
                <Clock format={config?.clock?.format} />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  },
);
