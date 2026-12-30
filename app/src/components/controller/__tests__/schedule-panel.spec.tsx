import { describe, it, expect, vi, beforeEach } from 'vite-plus/test';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useControllerPanels } from '@/hooks/useControllerPanels';
import { render } from '@/test/test-utils';
import { IScheduleItem } from '@/types';
import { SchedulePanel } from '../schedule-panel';

const controller = vi.hoisted(() => ({
  schedule: [] as IScheduleItem[],
  scheduleItem: undefined,
  selection: { scheduleItem: undefined, slide: undefined },
  addToSchedule: vi.fn(),
  moveItemInSchedule: vi.fn(),
  removeAllFromSchedule: vi.fn(),
  setScheduleItem: vi.fn(),
  removeFromSchedule: vi.fn(),
}));

vi.mock('@/hooks/useController', () => ({
  useController: (selector: (state: typeof controller) => unknown) => selector(controller),
}));
vi.mock('@/hooks/use-song-layout', () => ({ useSongLayout: () => undefined }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

const textItem = (id: string, title: string) =>
  ({ id, uniqueId: id, type: 'text', title, slides: [] }) as unknown as IScheduleItem;

describe('SchedulePanel', () => {
  beforeEach(() => {
    controller.schedule = [textItem('a', 'Welcome'), textItem('b', 'Announcements')];
  });

  it('lets every item be dragged without switching to a sorting mode', () => {
    render(<SchedulePanel />);

    expect(screen.getAllByRole('button', { name: 'schedule.actions.reorder' })).toHaveLength(2);
    expect(screen.getAllByTitle('schedule.items.open')).toHaveLength(2);
    expect(screen.getAllByTitle('schedule.items.removeFromSchedule')).toHaveLength(2);
  });

  it('ends every item with the same three buttons, after any item-specific ones', () => {
    controller.schedule = [
      { ...textItem('s', 'Amazing Grace'), type: 'song', artist: 'John Newton' } as IScheduleItem,
      textItem('t', 'Welcome'),
    ];
    render(<SchedulePanel />);

    const lastThreeTitles = (title: string) => {
      const card = screen.getByText(title).closest('[data-slot=card]') as HTMLElement;
      return within(card)
        .getAllByRole('button')
        .slice(-3)
        .map((button) => button.getAttribute('title'));
    };
    const expected = [
      'schedule.actions.reorder',
      'schedule.items.removeFromSchedule',
      'schedule.items.open',
    ];

    expect(lastThreeTitles('Amazing Grace')).toEqual(expected);
    expect(lastThreeTitles('Welcome')).toEqual(expected);
  });

  it('goes to the live panel when an item is opened', async () => {
    const user = userEvent.setup();
    useControllerPanels.setState({ activePanel: 'schedule' });
    render(<SchedulePanel />);

    await user.click(screen.getAllByTitle('schedule.items.open')[1]);

    expect(controller.setScheduleItem).toHaveBeenCalledWith(1);
    expect(useControllerPanels.getState().activePanel).toBe('live');
  });

  it('has nothing to drag with a single item', () => {
    controller.schedule = [textItem('a', 'Welcome')];
    render(<SchedulePanel />);

    expect(
      screen.queryByRole('button', { name: 'schedule.actions.reorder' }),
    ).not.toBeInTheDocument();
  });

  it('shows the empty state while the schedule is empty', () => {
    controller.schedule = [];
    render(<SchedulePanel emptyState={<p>Nothing here</p>} />);

    expect(screen.getByText('Nothing here')).toBeInTheDocument();
  });
});
