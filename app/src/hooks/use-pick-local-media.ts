import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { FileWithHandle } from 'browser-fs-access';
import { pickLocalMediaFile } from '@/lib/local-media/pick-local-media-file';
import { isSupportedMediaType } from '@/lib/local-media/media-kind';

/** Opens the file picker and tells the operator when the file cannot be used. */
export function usePickLocalMedia(): () => Promise<FileWithHandle | undefined> {
  const { t } = useTranslation('controller');

  return async () => {
    let file: FileWithHandle | undefined;
    try {
      file = await pickLocalMediaFile();
    } catch {
      toast.error(t('plan.media.pickError'));
      return undefined;
    }
    if (file && !isSupportedMediaType(file.type)) {
      toast.error(t('plan.media.unsupported', { fileName: file.name }));
      return undefined;
    }
    return file;
  };
}
