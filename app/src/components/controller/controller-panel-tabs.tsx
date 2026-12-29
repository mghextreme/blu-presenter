import { useTranslation } from 'react-i18next';
import PlusCircleIcon from '@heroicons/react/24/solid/PlusCircleIcon';
import QueueListIcon from '@heroicons/react/24/solid/QueueListIcon';
import PlayCircleIcon from '@heroicons/react/24/solid/PlayCircleIcon';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ControllerPanel, useControllerPanels } from '@/hooks/useControllerPanels';

const panels = [
  { panel: 'plan', Icon: PlusCircleIcon },
  { panel: 'schedule', Icon: QueueListIcon },
  { panel: 'live', Icon: PlayCircleIcon },
] as const;

/** Bottom bar that switches panels on screens too narrow to show them side by side. */
export function ControllerPanelTabs() {
  const { t } = useTranslation('controller');
  const activePanel = useControllerPanels((s) => s.activePanel);
  const setActivePanel = useControllerPanels((s) => s.setActivePanel);

  return (
    <nav className="shrink-0 border-t bg-background p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      <Tabs value={activePanel} onValueChange={(value) => setActivePanel(value as ControllerPanel)}>
        <TabsList className="h-12 w-full">
          {panels.map(({ panel, Icon }) => (
            <TabsTrigger key={panel} value={panel} className="h-full flex-col gap-0.5 text-xs">
              <Icon className="size-5" />
              {t(`tabs.${panel}`)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </nav>
  );
}
