import {
  Card,
  CardDescription,
  CardHeader,
  CardHeaderActions,
  CardHeaderText,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { IScheduleItem, IScheduleMedia, IScheduleSong, IScheduleText } from '@/types';
import { mediaKindOf } from '@/lib/local-media/media-kind';
import EyeIcon from '@heroicons/react/24/solid/EyeIcon';
import MusicalNoteIcon from '@heroicons/react/24/solid/MusicalNoteIcon';
import PencilIcon from '@heroicons/react/24/solid/PencilIcon';
import ShareIcon from '@heroicons/react/24/solid/ShareIcon';
import PlayIcon from '@heroicons/react/24/solid/PlayIcon';
import { parseISO, format } from 'date-fns';
import { Link, useParams } from 'react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { getLocaleConfig } from '@/components/ui/date-picker';
import { useAuth } from '@/hooks/useAuth';
import { useServices } from '@/hooks/useServices';
import { toast } from 'sonner';
import { OrganizationBar } from '@/components/app/organization-bar';
import { PageContent } from '@/components/shared/page-content';
import { ScheduleReferences } from '@/components/app/schedules/schedule-references';
import { SendScheduleToOrganization } from '@/components/app/schedules/send-schedule-to-organization';
import {
  absoluteUrl,
  sharedRehearsalPath,
  sharedSchedulePath,
  sharedSongPath,
} from '@/lib/share-links';

export function ViewSchedule() {
  const { t, i18n } = useTranslation('schedules');
  const { isLoggedIn } = useAuth();
  const params = useParams();
  const { schedulesService } = useServices();
  const { data } = useSuspenseQuery(schedulesService.byIdQuery(Number(params.id), params.secret));

  if (!data) {
    throw new Error(t('error.notFound'));
  }

  const lang = i18n.language?.substring(0, 2) ?? 'en';
  const { dateFns, formatStr } = getLocaleConfig(lang);

  let formattedDate = '';
  if (data.date) {
    const parsed = parseISO(data.date);
    formattedDate = format(parsed, formatStr, { locale: dateFns });
  }

  const getSongLink = (item: IScheduleItem): string | null => {
    if (item.type !== 'song') {
      return null;
    }

    const songItem = item as IScheduleSong;
    if (!params.secret) {
      return `/app/songs/${songItem.id}/view`;
    }

    return sharedSongPath(songItem);
  };

  const getRehearsalLink = (): string => {
    if (params.secret) {
      return sharedRehearsalPath({ id: data.id, secret: params.secret });
    }
    return `/app/schedules/${data.id}/rehearsal`;
  };

  const hasSongs = data.items?.some((item) => item.type === 'song');

  const copyShareableUrlToClipboard = async () => {
    const shareUrl = absoluteUrl(sharedSchedulePath(data));
    const clipboard = navigator.clipboard;
    if (!!clipboard) {
      await navigator.clipboard.writeText(shareUrl);
      toast.success(t('message.share.title'), {
        description: t('message.share.description'),
      });
    } else {
      window.open(shareUrl, '_blank');
    }
  };

  return (
    <>
      <title>{t('title.view', { name: data.title }) + ' - BluPresenter'}</title>
      <OrganizationBar organizations={[data.organization ?? null]}>
        <Button
          type="button"
          size="sm"
          title={t('actions.share')}
          onClick={copyShareableUrlToClipboard}
        >
          <ShareIcon className="size-3" />
        </Button>
        {hasSongs && (
          <Button type="button" size="sm" title={t('actions.rehearsal')} asChild>
            <Link to={getRehearsalLink()}>
              <PlayIcon className="size-3" />
            </Link>
          </Button>
        )}
        {isLoggedIn && <SendScheduleToOrganization schedule={data} />}
        {isLoggedIn && (
          <Button type="button" size="sm" title={t('actions.edit')} asChild>
            <Link to={`/app/schedules/${data.id}/edit`}>
              <PencilIcon className="size-3" />
            </Link>
          </Button>
        )}
      </OrganizationBar>

      <PageContent>
        {formattedDate && <h2 className="text-lg mb-4 opacity-50">{formattedDate}</h2>}

        <div className="space-y-3">
          {data.items?.map((item, index) => {
            const songItem = item.type === 'song' ? (item as IScheduleSong) : null;
            const textItem = item as IScheduleText;
            const mediaItem = item.type === 'media' ? (item as IScheduleMedia) : null;
            const songLink = getSongLink(item);
            const hasChords = songItem?.blocks?.some((block) =>
              block.lines?.some((line) => line.type === 'chords'),
            );

            return (
              <Card
                key={`schedule-item-${index}`}
                variant={item.type === 'comment' ? 'secondary' : 'default'}
              >
                <CardHeader>
                  <CardHeaderText>
                    <CardTitle>{item.title || t('view.untitled')}</CardTitle>
                    {songItem && !!songItem.artist && (
                      <CardDescription>{songItem.artist}</CardDescription>
                    )}
                    {item.type === 'text' && !!textItem.subtitle && (
                      <CardDescription>{textItem.subtitle}</CardDescription>
                    )}
                    {mediaItem && mediaItem.title !== mediaItem.fileName && (
                      <CardDescription>{mediaItem.fileName}</CardDescription>
                    )}
                    {mediaItem && (
                      <CardDescription>
                        {t(`view.media.${mediaKindOf(mediaItem.mimeType)}`)}
                      </CardDescription>
                    )}
                  </CardHeaderText>
                  <CardHeaderActions>
                    {songItem && (
                      <Badge
                        className="me-3 p-1 my-auto"
                        variant={hasChords ? 'color-4' : 'outline'}
                        title={
                          hasChords ? t('view.chords.available') : t('view.chords.notAvailable')
                        }
                      >
                        <MusicalNoteIcon className="size-2" />
                      </Badge>
                    )}
                    {songLink && (
                      <Button type="button" size="sm" title={t('actions.view')} asChild>
                        <Link to={songLink}>
                          <EyeIcon className="size-3" />
                        </Link>
                      </Button>
                    )}
                  </CardHeaderActions>
                </CardHeader>
              </Card>
            );
          })}
        </div>

        {/* References, incl. the generated playlist actions (add / re-sync) */}
        <ScheduleReferences schedule={data} />

        {isLoggedIn && (
          <div className="flex flex-row align-start space-x-2 mt-4">
            <Button className="flex-0" type="button" variant="secondary" asChild>
              <Link to="/app/schedules">{t('button.back')}</Link>
            </Button>
          </div>
        )}
      </PageContent>
    </>
  );
}
