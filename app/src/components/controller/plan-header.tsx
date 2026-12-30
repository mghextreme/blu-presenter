import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import ArrowLeftIcon from '@heroicons/react/24/solid/ArrowLeftIcon';
import Cog6ToothIcon from '@heroicons/react/24/solid/Cog6ToothIcon';

type PlanHeaderProps = {
  title: string;
  onBack?: () => void;
  onOpenConfiguration?: () => void;
};

export function PlanHeader({ title, onBack, onOpenConfiguration }: Readonly<PlanHeaderProps>) {
  const { t } = useTranslation('controller');

  return (
    <div className="flex items-center gap-2 min-h-9">
      {onBack && (
        <Button type="button" variant="ghost" size="icon" title={t('plan.back')} onClick={onBack}>
          <ArrowLeftIcon className="size-5" />
        </Button>
      )}
      <h2 className={cn('flex-1 truncate font-semibold', !onBack && 'ps-2')}>{title}</h2>
      {onOpenConfiguration && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          title={t('plan.pages.configuration')}
          onClick={onOpenConfiguration}
        >
          <Cog6ToothIcon className="size-5" />
        </Button>
      )}
    </div>
  );
}
