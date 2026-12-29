import { describe, it, expect, vi } from 'vite-plus/test';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { render } from '@/test/test-utils';
import { ScheduleEmptyState } from '../schedule-empty-state';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

describe('ScheduleEmptyState', () => {
  it('offers to load a schedule or add a song', async () => {
    const user = userEvent.setup();
    const onOpenPlanPage = vi.fn();
    render(<ScheduleEmptyState onOpenPlanPage={onOpenPlanPage} />);

    await user.click(screen.getByRole('button', { name: 'schedule.empty.loadSchedule' }));
    await user.click(screen.getByRole('button', { name: 'schedule.empty.addSong' }));

    expect(onOpenPlanPage).toHaveBeenNthCalledWith(1, 'schedules');
    expect(onOpenPlanPage).toHaveBeenNthCalledWith(2, 'search');
  });
});
