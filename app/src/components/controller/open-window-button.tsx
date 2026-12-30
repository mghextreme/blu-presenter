import { useTranslation } from 'react-i18next';
import { v4 } from 'uuid';
import PlayIcon from '@heroicons/react/24/solid/PlayIcon';
import { Button } from '@/components/ui/button';
import { useController } from '@/hooks/useController';
import { IWindow } from '@/types';

/** Opens a projector window. Inside a narrow container query parent it shows only the icon. */
export function OpenWindowButton() {
  const { t } = useTranslation('controller');
  const { addWindow } = useController((s) => ({ addWindow: s.addWindow }));
  const label = t('controls.windows.open');

  return (
    <Button title={label} onClick={() => addWindow({ id: v4() } as IWindow)}>
      <span className="@max-xl:sr-only">{label}</span>
      <PlayIcon className="size-4" />
    </Button>
  );
}
