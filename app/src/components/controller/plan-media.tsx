import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useController } from '@/hooks/useController';
import { useLocalMedia } from '@/lib/local-media/local-media.store';
import { usePickLocalMedia } from '@/hooks/use-pick-local-media';
import { toScheduleMedia } from '@/lib/local-media/to-schedule-media';
import PlusIcon from '@heroicons/react/24/solid/PlusIcon';
import PlayIcon from '@heroicons/react/24/solid/PlayIcon';
import FolderIcon from '@heroicons/react/24/solid/FolderIcon';

type PlanMediaProps = {
  showOpen?: boolean;
  onAdded?: () => void;
};

type PickedMedia = {
  mediaKey: string;
  fileName: string;
  mimeType: string;
};

export function PlanMedia({ showOpen = true, onAdded }: Readonly<PlanMediaProps>) {
  const { t } = useTranslation('controller');

  const { addToSchedule, setScheduleItem } = useController((s) => ({
    addToSchedule: s.addToSchedule,
    setScheduleItem: s.setScheduleItem,
  }));
  const register = useLocalMedia((s) => s.register);
  const pickFile = usePickLocalMedia();

  const [picked, setPicked] = useState<PickedMedia | undefined>(undefined);
  const [title, setTitle] = useState<string>('');

  const toItem = (media: PickedMedia) => toScheduleMedia({ ...media, title: title.trim() });

  const choose = async () => {
    const file = await pickFile();
    if (!file) return;

    const mediaKey = await register(file);
    setPicked({ mediaKey, fileName: file.name, mimeType: file.type });
  };

  const add = () => {
    if (!picked) return;
    const item = toItem(picked);
    addToSchedule(item);
    toast.success(t('plan.media.addedToSchedule', { title: item.title }));
    setPicked(undefined);
    setTitle('');
    onAdded?.();
  };

  const open = () => {
    if (picked) setScheduleItem(toItem(picked));
  };

  return (
    <div className="flex flex-col w-full space-y-3">
      <p className="text-sm text-muted-foreground">{t('plan.media.description')}</p>
      <Button type="button" variant="outline" autoFocus onClick={() => void choose()}>
        <FolderIcon className="size-4" />
        {t('plan.media.actions.choose')}
      </Button>
      {picked && <p className="text-sm break-all">{picked.fileName}</p>}
      <div className="flex flex-col space-y-2">
        <Label htmlFor="plan-media-title">{t('plan.media.input.title')}</Label>
        <Input
          id="plan-media-title"
          autoComplete="off"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>
      <div className="flex justify-end space-x-2">
        <Button type="button" title={t('plan.media.actions.add')} onClick={add} disabled={!picked}>
          <PlusIcon className="size-3"></PlusIcon>
        </Button>
        {showOpen && (
          <Button
            type="button"
            title={t('plan.media.actions.open')}
            onClick={open}
            disabled={!picked}
          >
            <PlayIcon className="size-3"></PlayIcon>
          </Button>
        )}
      </div>
    </div>
  );
}
