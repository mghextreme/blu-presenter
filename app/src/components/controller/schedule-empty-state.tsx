import { useTranslation } from 'react-i18next';
import CalendarIcon from '@heroicons/react/24/solid/CalendarIcon';
import MusicalNoteIcon from '@heroicons/react/24/solid/MusicalNoteIcon';
import { Button } from '@/components/ui/button';
import type { PlanPage } from '@/types';

type ScheduleEmptyStateProps = {
  onOpenPlanPage: (page: PlanPage) => void;
};

export function ScheduleEmptyState({ onOpenPlanPage }: Readonly<ScheduleEmptyStateProps>) {
  const { t } = useTranslation('controller');

  return (
    <div className="mt-3 flex flex-col items-center gap-3 rounded border border-dashed p-6 text-center">
      <p className="text-muted-foreground">{t('schedule.empty.title')}</p>
      <div className="flex w-full flex-wrap justify-center gap-2">
        <Button
          type="button"
          variant="outline"
          className="h-auto min-h-9 max-w-full whitespace-normal"
          onClick={() => onOpenPlanPage('schedules')}
        >
          <CalendarIcon />
          {t('schedule.empty.loadSchedule')}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-auto min-h-9 max-w-full whitespace-normal"
          onClick={() => onOpenPlanPage('search')}
        >
          <MusicalNoteIcon />
          {t('schedule.empty.addSong')}
        </Button>
      </div>
    </div>
  );
}
