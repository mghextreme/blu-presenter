import type { ComponentType, SVGProps } from 'react';
import { useTranslation } from 'react-i18next';
import PlusCircleIcon from '@heroicons/react/24/solid/PlusCircleIcon';
import QueueListIcon from '@heroicons/react/24/solid/QueueListIcon';
import PlayCircleIcon from '@heroicons/react/24/solid/PlayCircleIcon';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useController } from '@/hooks/useController';
import { ControllerPanel, useControllerPanels } from '@/hooks/useControllerPanels';

type PanelTab = {
  panel: ControllerPanel;
  labelKey: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  showsCount?: boolean;
};

const phoneTabs: PanelTab[] = [
  { panel: 'plan', labelKey: 'tabs.plan', Icon: PlusCircleIcon },
  { panel: 'schedule', labelKey: 'tabs.schedule', Icon: QueueListIcon, showsCount: true },
  { panel: 'live', labelKey: 'tabs.live', Icon: PlayCircleIcon },
];
// Tablets show the schedule and live panels side by side, so one tab opens both.
const tabletTabs: PanelTab[] = [
  phoneTabs[0],
  { panel: 'schedule', labelKey: 'tabs.scheduleAndLive', Icon: QueueListIcon, showsCount: true },
];

function ScheduleCount() {
  const { count } = useController((s) => ({ count: s.schedule.length }));
  if (count === 0) return null;

  return (
    <span
      key={count}
      className="ms-1 inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[0.7rem] leading-5 font-semibold text-primary-foreground animate-in zoom-in-50 duration-300"
    >
      {count}
    </span>
  );
}

function PanelTabList({ tabs }: Readonly<{ tabs: PanelTab[] }>) {
  const { t } = useTranslation('controller');

  return (
    <TabsList className="h-12 w-full">
      {tabs.map(({ panel, labelKey, Icon, showsCount }) => (
        <TabsTrigger key={panel} value={panel} className="h-full flex-col gap-0.5 text-xs">
          <Icon className="size-5" />
          <span className="flex items-center">
            {t(labelKey)}
            {showsCount && <ScheduleCount />}
          </span>
        </TabsTrigger>
      ))}
    </TabsList>
  );
}

/** Bottom bar that switches panels on screens too narrow to show all three side by side. */
export function ControllerPanelTabs() {
  const activePanel = useControllerPanels((s) => s.activePanel);
  const setActivePanel = useControllerPanels((s) => s.setActivePanel);
  const selectPanel = (value: string) => setActivePanel(value as ControllerPanel);

  return (
    <nav className="shrink-0 border-t bg-background p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      <Tabs value={activePanel} onValueChange={selectPanel} className="md:hidden">
        <PanelTabList tabs={phoneTabs} />
      </Tabs>
      <Tabs
        value={activePanel === 'plan' ? 'plan' : 'schedule'}
        onValueChange={selectPanel}
        className="hidden md:flex"
      >
        <PanelTabList tabs={tabletTabs} />
      </Tabs>
    </nav>
  );
}
