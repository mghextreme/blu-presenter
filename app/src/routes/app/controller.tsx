import { useTranslation } from 'react-i18next';
import { PlanPanel } from '@/components/controller/plan-panel';
import { SchedulePanel } from '@/components/controller/schedule-panel';
import { ScheduleEmptyState } from '@/components/controller/schedule-empty-state';
import { LivePanel } from '@/components/controller/live-panel';
import { ControllerPanelTabs } from '@/components/controller/controller-panel-tabs';
import { SearchProvider } from '@/hooks/search.provider';
import { useServices } from '@/hooks/useServices';
import { ControllerPanel, useControllerPanels } from '@/hooks/useControllerPanels';
import { cn } from '@/lib/utils';
import { PlanPage } from '@/types';

export function Controller() {
  const { t } = useTranslation('controller');
  const { songsService } = useServices();

  const activePanel = useControllerPanels((s) => s.activePanel);
  const setActivePanel = useControllerPanels((s) => s.setActivePanel);
  const planPage = useControllerPanels((s) => s.planPage);
  const setPlanPage = useControllerPanels((s) => s.setPlanPage);

  const openPlanPage = (page: PlanPage) => {
    setPlanPage(page);
    setActivePanel('plan');
  };
  const panelClassName = (panel: ControllerPanel) =>
    cn(
      'hidden min-w-0 overflow-hidden rounded bg-background lg:block lg:w-1/3',
      activePanel === panel && 'block max-lg:flex-1',
    );

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-card">
      <title>{t('title') + ' - BluPresenter'}</title>
      <SearchProvider songsService={songsService}>
        <div id="controller" className="flex min-h-0 flex-1 gap-3 p-3">
          <section aria-label={t('tabs.plan')} className={panelClassName('plan')}>
            <PlanPanel page={planPage} onPageChange={setPlanPage} />
          </section>
          <section aria-label={t('tabs.schedule')} className={panelClassName('schedule')}>
            <SchedulePanel emptyState={<ScheduleEmptyState onOpenPlanPage={openPlanPage} />} />
          </section>
          <section aria-label={t('tabs.live')} className={panelClassName('live')}>
            <LivePanel />
          </section>
        </div>
      </SearchProvider>
      <div className="lg:hidden">
        <ControllerPanelTabs />
      </div>
    </div>
  );
}
