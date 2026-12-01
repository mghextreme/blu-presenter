import { useController } from '@/hooks/useController';
import { SongLayoutBlock } from '@/lib/song-layout';
import { ContentSelector } from './content-selector';
import { ISlide } from '@/types';

type SlideSelectorParams = {
  slide: ISlide;
  /** The song block shown on this slide; its comments are listed when enabled. */
  layoutBlock?: SongLayoutBlock;
  selected?: boolean;
  disabled?: boolean;
  scheduleItemIndex?: number;
  index: number;
};

type SlideRow = { kind: 'content'; contentIndex: number } | { kind: 'comment'; text: string };

export function SlideSelector({
  slide,
  layoutBlock,
  selected = false,
  disabled = false,
  scheduleItemIndex,
  index,
}: Readonly<SlideSelectorParams>) {
  const { mode, selection, setSelection, showComments } = useController((s) => ({
    mode: s.mode,
    selection: s.selection,
    setSelection: s.setSelection,
    showComments: s.config.showComments,
  }));

  const isEmpty = (slide?.content?.length ?? 0) == 0;
  const isSelected = (mode == 'slide' || isEmpty) && selected;

  return (
    <div
      className={
        'flex flex-row align-stretch justify-stretch my-2 rounded' +
        (!disabled && (mode == 'slide' || isEmpty) ? ' cursor-pointer hover:bg-card' : '') +
        (isSelected ? ' bg-selected' : '')
      }
      onClick={
        !disabled && (mode == 'slide' || isEmpty)
          ? () =>
              setSelection({
                scheduleItem: scheduleItemIndex,
                slide: index,
                part: 0,
              })
          : undefined
      }
    >
      <div className={'flex-0 p-1 me-3 rounded min-h-8' + (isSelected ? '' : ' bg-card')}></div>
      <div className="flex-1">
        {slideRows(slide, showComments ? layoutBlock : undefined).map((row, ix) => {
          const key = `${mode}-${ix}`;
          if (row.kind === 'comment') {
            return (
              <p key={key} className="py-1 whitespace-pre-wrap italic text-green-600">
                {row.text}
              </p>
            );
          }
          const content = slide.content?.[row.contentIndex];
          return (
            content && (
              <ContentSelector
                key={key}
                content={content}
                scheduleItemIndex={scheduleItemIndex}
                slideIndex={index}
                contentIndex={row.contentIndex}
                selected={selected && selection.part == row.contentIndex}
                disabled={disabled}
              ></ContentSelector>
            )
          );
        })}
      </div>
    </div>
  );
}

function slideRows(slide: ISlide, layoutBlock?: SongLayoutBlock): SlideRow[] {
  if (!layoutBlock) {
    return (slide?.content ?? []).map((_, contentIndex) => ({ kind: 'content', contentIndex }));
  }
  return layoutBlock.items.map((item) =>
    item.kind === 'comment'
      ? { kind: 'comment', text: item.text }
      : { kind: 'content', contentIndex: item.partIndex },
  );
}
