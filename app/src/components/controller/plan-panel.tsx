import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PlanPage } from '@/types';
import { PlanHeader } from './plan-header';
import { PlanMenu, PlanMenuEntry } from './plan-menu';
import { PlanSchedules } from './plan-schedules';
import { PlanSearch } from './plan-search';
import { PlanText } from './plan-text';
import { PlanComment } from './plan-comment';
import { PlanMedia } from './plan-media';
import { PlanConfiguration } from './plan-configuration';
import CalendarIcon from '@heroicons/react/24/solid/CalendarIcon';
import MusicalNoteIcon from '@heroicons/react/24/solid/MusicalNoteIcon';
import Bars3BottomLeftIcon from '@heroicons/react/24/solid/Bars3BottomLeftIcon';
import ChatBubbleLeftEllipsisIcon from '@heroicons/react/24/solid/ChatBubbleLeftEllipsisIcon';
import PhotoIcon from '@heroicons/react/24/solid/PhotoIcon';

type PlanPanelProps = {
  showConfiguration?: boolean;
  showSchedules?: boolean;
  showOpen?: boolean;
  /** Controlled page. When omitted the panel manages its own navigation. */
  page?: PlanPage;
  onPageChange?: (page: PlanPage) => void;
};

const PAGE_TITLE_KEYS: Record<Exclude<PlanPage, 'menu'>, string> = {
  schedules: 'plan.pages.schedule',
  search: 'plan.pages.song',
  text: 'plan.pages.text',
  comment: 'plan.pages.comment',
  media: 'plan.pages.media',
  configuration: 'plan.pages.configuration',
};

export function PlanPanel({
  showConfiguration = true,
  showSchedules = true,
  showOpen = true,
  page,
  onPageChange,
}: Readonly<PlanPanelProps>) {
  const { t } = useTranslation('controller');

  const [internalPage, setInternalPage] = useState<PlanPage>('menu');
  const currentPage = page ?? internalPage;

  const navigate = (next: PlanPage) => {
    setInternalPage(next);
    onPageChange?.(next);
  };
  const backToMenu = () => navigate('menu');

  const menuEntries: PlanMenuEntry[] = [
    ...(showSchedules
      ? [{ page: 'schedules' as const, label: t('plan.pages.schedule'), Icon: CalendarIcon }]
      : []),
    { page: 'search', label: t('plan.pages.song'), Icon: MusicalNoteIcon },
    { page: 'text', label: t('plan.pages.text'), Icon: Bars3BottomLeftIcon },
    { page: 'comment', label: t('plan.pages.comment'), Icon: ChatBubbleLeftEllipsisIcon },
    { page: 'media', label: t('plan.pages.media'), Icon: PhotoIcon },
  ];

  const isMenu = currentPage === 'menu';
  const showHeader = !isMenu || showConfiguration;

  return (
    <div id="plan" className="flex flex-col gap-3 p-3 h-full">
      {showHeader && (
        <>
          <PlanHeader
            title={isMenu ? t('tabs.plan') : t(PAGE_TITLE_KEYS[currentPage])}
            onBack={isMenu ? undefined : backToMenu}
            onOpenConfiguration={
              showConfiguration && currentPage !== 'configuration'
                ? () => navigate('configuration')
                : undefined
            }
          />
          <hr className="border-t" />
        </>
      )}
      <div className="flex flex-col flex-1 min-h-0 overflow-y-auto">
        {isMenu ? (
          <PlanMenu entries={menuEntries} onSelect={navigate} />
        ) : (
          <PlanPageContent page={currentPage} showOpen={showOpen} onScheduleLoaded={backToMenu} />
        )}
      </div>
    </div>
  );
}

type PlanPageContentProps = {
  page: Exclude<PlanPage, 'menu'>;
  showOpen: boolean;
  onScheduleLoaded: () => void;
};

/** Pages stay open after adding, so several items can be added in a row; loading a whole schedule is done. */
function PlanPageContent({ page, showOpen, onScheduleLoaded }: Readonly<PlanPageContentProps>) {
  switch (page) {
    case 'schedules':
      return <PlanSchedules onLoaded={onScheduleLoaded} />;
    case 'search':
      return <PlanSearch showOpen={showOpen} />;
    case 'text':
      return <PlanText showOpen={showOpen} />;
    case 'comment':
      return <PlanComment />;
    case 'media':
      return <PlanMedia showOpen={showOpen} />;
    case 'configuration':
      return <PlanConfiguration />;
  }
}
