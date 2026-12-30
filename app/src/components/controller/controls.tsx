import { useController } from '@/hooks/useController';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import ArrowLeftIcon from '@heroicons/react/24/outline/ArrowLeftIcon';
import ArrowRightIcon from '@heroicons/react/24/outline/ArrowRightIcon';
import EyeSlashSolidIcon from '@heroicons/react/24/solid/EyeSlashIcon';
import FingerPrintSolidIcon from '@heroicons/react/24/solid/FingerPrintIcon';
import { cn } from '@/lib/utils';

interface ControlsProps {
  showBlank?: boolean;
  showLogo?: boolean;
  className?: string;
}

export function Controls({
  showBlank = true,
  showLogo = false,
  className,
}: Readonly<ControlsProps>) {
  const { t } = useTranslation('controller');

  const { next, previous, setBlank, setLogo, overrideSlide, clearOverrideSlide } = useController(
    (s) => ({
      next: s.next,
      previous: s.previous,
      setBlank: s.setBlank,
      setLogo: s.setLogo,
      overrideSlide: s.overrideSlide,
      clearOverrideSlide: s.clearOverrideSlide,
    }),
  );

  const toggleBlank = () => {
    if (overrideSlide?.id == 'blank') {
      clearOverrideSlide();
    } else {
      setBlank();
    }
  };
  const toggleLogo = () => {
    if (overrideSlide?.id == 'logo') {
      clearOverrideSlide();
    } else {
      setLogo();
    }
  };

  return (
    <div
      id="controls"
      className={cn('p-3 flex gap-2 flex-0 justify-between items-center', className)}
    >
      <Button onClick={previous} title={t('controls.previous')} className="flex-1" type="button">
        <ArrowLeftIcon className="size-4" />
      </Button>
      {showBlank && (
        <Button
          onClick={toggleBlank}
          title={t('controls.blank')}
          aria-pressed={overrideSlide?.id == 'blank'}
          className="flex-1"
          type="button"
          variant={overrideSlide?.id == 'blank' ? 'muted' : 'default'}
        >
          <EyeSlashSolidIcon className="size-4" />
        </Button>
      )}
      {showLogo && (
        <Button
          onClick={toggleLogo}
          title={t('controls.logo')}
          className="flex-1"
          type="button"
          variant={overrideSlide?.id == 'logo' ? 'muted' : 'default'}
        >
          <FingerPrintSolidIcon className="size-4" />
        </Button>
      )}
      <Button onClick={next} title={t('controls.next')} className="flex-1" type="button">
        <ArrowRightIcon className="size-4" />
      </Button>
    </div>
  );
}
