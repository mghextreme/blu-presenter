import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { CardDescription } from '@/components/ui/card';
import { useLocalMediaEntry } from '@/hooks/use-local-media-entry';
import { useLocalMedia } from '@/lib/local-media/local-media.store';
import { usePickLocalMedia } from '@/hooks/use-pick-local-media';
import { mediaKindOf } from '@/lib/local-media/media-kind';
import { IScheduleMedia } from '@/types';
import LockOpenIcon from '@heroicons/react/24/solid/LockOpenIcon';
import FolderIcon from '@heroicons/react/24/solid/FolderIcon';

type MediaItemActionsProps = {
  item: IScheduleMedia;
};

/** Lets the operator make a media item playable again on this device. */
export function MediaItemActions({ item }: Readonly<MediaItemActionsProps>) {
  const { t } = useTranslation('controller');
  const entry = useLocalMediaEntry(item.mediaKey);
  const allow = useLocalMedia((s) => s.allow);
  const register = useLocalMedia((s) => s.register);
  const pickFile = usePickLocalMedia();

  const locate = async () => {
    const file = await pickFile();
    if (!file) return;
    if (mediaKindOf(file.type) !== mediaKindOf(item.mimeType)) {
      toast.error(t('schedule.media.wrongKind', { fileName: item.fileName }));
      return;
    }
    await register(file, item.mediaKey);
  };

  if (entry?.status === 'needs-permission') {
    return (
      <Button
        size="sm"
        title={t('schedule.media.allow', { fileName: item.fileName })}
        onClick={() => void allow(item.mediaKey)}
      >
        <LockOpenIcon className="size-3" />
      </Button>
    );
  }

  if (entry?.status === 'missing') {
    return (
      <Button
        size="sm"
        title={t('schedule.media.locate', { fileName: item.fileName })}
        onClick={() => void locate()}
      >
        <FolderIcon className="size-3" />
      </Button>
    );
  }

  return null;
}

/** Explains why a media item cannot be shown on this device. */
export function MediaItemStatus({ item }: Readonly<MediaItemActionsProps>) {
  const { t } = useTranslation('controller');
  const entry = useLocalMediaEntry(item.mediaKey);

  if (entry?.status === 'needs-permission') {
    return <CardDescription>{t('schedule.media.needsPermission')}</CardDescription>;
  }
  if (entry?.status === 'missing') {
    return <CardDescription>{t('schedule.media.missing')}</CardDescription>;
  }
  return null;
}
