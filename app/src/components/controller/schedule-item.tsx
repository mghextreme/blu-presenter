import { ReactNode, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardHeaderActions,
  CardHeaderText,
  CardTitle,
} from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useController } from '@/hooks/useController';
import { useControllerPanels } from '@/hooks/useControllerPanels';
import { useSongLayout } from '@/hooks/use-song-layout';
import { layoutBlockForSlide } from '@/lib/song-layout';
import { IScheduleItem, IScheduleMedia, IScheduleSong, IScheduleText } from '@/types';
import PlayIcon from '@heroicons/react/24/solid/PlayIcon';
import ChevronUpDownIcon from '@heroicons/react/24/solid/ChevronUpDownIcon';
import TrashIcon from '@heroicons/react/24/solid/TrashIcon';
import { SlideSelector } from './slide-selector';
import { MediaItemActions, MediaItemStatus } from './media-item-actions';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { OrgBadge } from '@/components/shared/org-badge';
import { ListItemBadgesAndActions } from '@/components/shared/list-item-badges-and-actions';
import {
  listItemActionsClassName,
  listItemHeaderClassName,
  listItemTextClassName,
} from '@/lib/list-item-layout';

type ScheduleItemParams = {
  item: IScheduleItem;
  selected?: boolean;
  index: number;
  /** Placed after the item-specific actions, so the last three buttons line up across items. */
  dragHandle?: ReactNode;
  showOpen?: boolean;
  showOrganization?: boolean;
};

export function ScheduleItem({
  item,
  selected = false,
  index,
  dragHandle,
  showOpen = true,
  showOrganization = false,
}: Readonly<ScheduleItemParams>) {
  const { t } = useTranslation('controller');

  const { setScheduleItem, removeFromSchedule } = useController((s) => ({
    setScheduleItem: s.setScheduleItem,
    removeFromSchedule: s.removeFromSchedule,
  }));
  const setActivePanel = useControllerPanels((s) => s.setActivePanel);
  const layout = useSongLayout(item);

  const loadItem = () => {
    setScheduleItem(index);
    setActivePanel('live');
  };

  const removeItem = () => {
    removeFromSchedule(index);
  };

  const [isExpanded, setExpanded] = useState<boolean>(false);
  const song = item as IScheduleSong;
  const text = item as IScheduleText;

  return (
    <Card
      variant={item.type === 'comment' ? 'secondary' : 'default'}
      className="mt-3 animate-in fade-in-0 slide-in-from-top-2 duration-300"
    >
      <Collapsible open={isExpanded} onOpenChange={setExpanded} className="w-full">
        <CardHeader
          className={cn(
            listItemHeaderClassName,
            item.type === 'comment' && 'py-2',
            selected && (item.type === 'comment' ? 'bg-gray-300 dark:bg-gray-700' : 'bg-selected'),
          )}
        >
          <CardHeaderText className={listItemTextClassName}>
            <CardTitle
              className={cn(item.type === 'comment' && 'font-normal text-sm text-muted-foreground')}
            >
              {item?.title}
            </CardTitle>
            {item.type === 'song' && !!song?.artist && (
              <CardDescription>{song?.artist}</CardDescription>
            )}
            {item.type === 'text' && !!text?.subtitle && (
              <CardDescription>{text?.subtitle}</CardDescription>
            )}
            {item.type === 'media' && item.title !== (item as IScheduleMedia).fileName && (
              <CardDescription>{(item as IScheduleMedia).fileName}</CardDescription>
            )}
            {item.type === 'media' && <MediaItemStatus item={item as IScheduleMedia} />}
          </CardHeaderText>
          <CardHeaderActions className={listItemActionsClassName}>
            <ListItemBadgesAndActions
              className="w-full"
              badges={
                item.type === 'song' &&
                showOrganization && <OrgBadge organization={song?.organization} />
              }
              actions={
                <>
                  {item.type === 'media' && <MediaItemActions item={item as IScheduleMedia} />}
                  {item.type === 'song' && (
                    <CollapsibleTrigger asChild>
                      <Button size="sm" variant="secondary" title={t('schedule.items.expand')}>
                        <ChevronUpDownIcon className="size-4"></ChevronUpDownIcon>
                      </Button>
                    </CollapsibleTrigger>
                  )}
                  {dragHandle}
                  <Button
                    size="sm"
                    title={t('schedule.items.removeFromSchedule')}
                    onClick={removeItem}
                    variant={item.type === 'comment' ? 'secondary' : 'default'}
                  >
                    <TrashIcon className="size-3"></TrashIcon>
                  </Button>
                  {showOpen && (
                    <Button
                      size="sm"
                      title={t('schedule.items.open')}
                      onClick={loadItem}
                      variant={item.type === 'comment' ? 'secondary' : 'default'}
                    >
                      <PlayIcon className="size-3"></PlayIcon>
                    </Button>
                  )}
                </>
              }
            />
          </CardHeaderActions>
        </CardHeader>
        {item.type === 'song' && item?.slides && (
          <CollapsibleContent>
            <CardContent className="bg-background pt-3">
              {item?.slides.map((s, ix) => (
                <SlideSelector
                  key={ix}
                  slide={s}
                  layoutBlock={layoutBlockForSlide(layout, ix)}
                  index={ix}
                  scheduleItemIndex={index}
                ></SlideSelector>
              ))}
            </CardContent>
          </CollapsibleContent>
        )}
      </Collapsible>
    </Card>
  );
}
