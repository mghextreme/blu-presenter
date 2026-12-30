import { describe, it, expect, vi, beforeEach } from 'vite-plus/test';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { render } from '@/test/test-utils';
import { useControllerPanels } from '@/hooks/useControllerPanels';
import { ControllerPanelTabs } from '../controller-panel-tabs';

const controller = vi.hoisted(() => ({ schedule: [] as unknown[] }));

vi.mock('@/hooks/useController', () => ({
  useController: (selector: (state: typeof controller) => unknown) => selector(controller),
}));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

describe('ControllerPanelTabs', () => {
  beforeEach(() => {
    controller.schedule = [];
    useControllerPanels.setState({ activePanel: 'plan' });
  });

  it('shows how many items the schedule has', () => {
    controller.schedule = [{}, {}, {}];
    render(<ControllerPanelTabs />);

    const scheduleTab = screen.getByText('tabs.schedule').closest('[role="tab"]') as HTMLElement;
    expect(within(scheduleTab).getByText('3')).toBeInTheDocument();
  });

  it('shows no count while the schedule is empty', () => {
    render(<ControllerPanelTabs />);

    expect(screen.getByRole('tab', { name: 'tabs.schedule' })).toBeInTheDocument();
  });

  it('opens schedule and live together from the tablet tab', async () => {
    const user = userEvent.setup();
    render(<ControllerPanelTabs />);

    await user.click(screen.getByRole('tab', { name: 'tabs.scheduleAndLive', hidden: true }));

    expect(useControllerPanels.getState().activePanel).toBe('schedule');
  });
});
