import { useTranslation } from 'react-i18next';
import { ISlideContent, ISlideMediaContent, ISlideTextContent, ISlideTitleContent } from '@/types';
import { useController } from '@/hooks/useController';

type ContentSelectorParams = {
  content: ISlideContent;
  selected?: boolean;
  disabled?: boolean;
  slideIndex: number;
  scheduleItemIndex?: number;
  contentIndex: number;
};

export function ContentSelector({
  content,
  selected = false,
  disabled = false,
  slideIndex,
  scheduleItemIndex,
  contentIndex,
}: Readonly<ContentSelectorParams>) {
  const { t } = useTranslation('controller');
  const { mode, setSelection } = useController((s) => ({
    mode: s.mode,
    setSelection: s.setSelection,
  }));

  const getTitleContent = (content: ISlideTitleContent) => {
    let result = content.title;
    if (content.subtitle) {
      result += '\n' + content.subtitle;
    }
    return result;
  };

  const getTextContent = (content: ISlideTextContent) => {
    return content.text;
  };

  return (
    <div
      data-part-selected={mode == 'part' && selected ? 'true' : undefined}
      className={
        'flex flex-row align-stretch justify-stretch my-2 rounded' +
        (!disabled && mode == 'part' ? ' cursor-pointer hover:bg-card' : '') +
        (mode == 'part' && selected ? ' bg-selected' : '')
      }
      onClick={
        !disabled && mode == 'part'
          ? () =>
              setSelection({
                scheduleItem: scheduleItemIndex,
                slide: slideIndex,
                part: contentIndex,
              })
          : undefined
      }
    >
      {mode == 'part' ? (
        <div className={'flex-0 p-1 me-3 rounded min-h-8' + (selected ? '' : ' bg-card')}></div>
      ) : undefined}
      <div className="flex-1 py-1 whitespace-pre-wrap rounded">
        {content.type == 'title' ? getTitleContent(content as ISlideTitleContent) : undefined}
        {content.type == 'lyrics' ? getTextContent(content as ISlideTextContent) : undefined}
        {content.type == 'media'
          ? t(`schedule.media.kind.${(content as ISlideMediaContent).kind}`)
          : undefined}
      </div>
    </div>
  );
}
