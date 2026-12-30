import { describe, it, expect, vi } from 'vite-plus/test';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PlanPanel } from '../plan-panel';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

vi.mock('../plan-schedules', () => ({
  PlanSchedules: ({ onLoaded }: { onLoaded: () => void }) => (
    <button onClick={onLoaded}>Load schedule</button>
  ),
}));
vi.mock('../plan-search', () => ({
  PlanSearch: () => <button>Add song</button>,
}));
vi.mock('../plan-text', () => ({
  PlanText: () => <button>Add text</button>,
}));
vi.mock('../plan-comment', () => ({
  PlanComment: () => <p>Comment form</p>,
}));
vi.mock('../plan-media', () => ({
  PlanMedia: () => <p>Media form</p>,
}));
vi.mock('../plan-configuration', () => ({
  PlanConfiguration: () => <p>Configuration form</p>,
}));

const menuLabels = [
  'plan.pages.schedule',
  'plan.pages.song',
  'plan.pages.text',
  'plan.pages.comment',
  'plan.pages.media',
];

describe('PlanPanel', () => {
  it('starts on a menu with one button per page and no configuration entry', () => {
    render(<PlanPanel />);

    for (const label of menuLabels) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
    }
    expect(screen.queryByRole('button', { name: 'plan.back' })).not.toBeInTheDocument();
    expect(screen.queryByText('Configuration form')).not.toBeInTheDocument();
  });

  it('opens a page with its title and returns to the menu with back', async () => {
    const user = userEvent.setup();
    render(<PlanPanel />);

    await user.click(screen.getByRole('button', { name: 'plan.pages.comment' }));

    expect(screen.getByRole('heading', { name: 'plan.pages.comment' })).toBeInTheDocument();
    expect(screen.getByText('Comment form')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'plan.back' }));

    expect(screen.queryByText('Comment form')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'plan.pages.song' })).toBeInTheDocument();
  });

  it('opens the configuration from the header', async () => {
    const user = userEvent.setup();
    render(<PlanPanel />);

    await user.click(screen.getByRole('button', { name: 'plan.pages.configuration' }));

    expect(screen.getByText('Configuration form')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'plan.pages.configuration' })).toBeInTheDocument();
  });

  it.each([
    ['plan.pages.song', 'Add song'],
    ['plan.pages.text', 'Add text'],
  ])('stays on %s after adding, so several items can be added in a row', async (page, action) => {
    const user = userEvent.setup();
    render(<PlanPanel />);

    await user.click(screen.getByRole('button', { name: page }));
    await user.click(screen.getByRole('button', { name: action }));

    expect(screen.getByRole('heading', { name: page })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: action })).toBeInTheDocument();
  });

  it('returns to the menu once a whole schedule is loaded', async () => {
    const user = userEvent.setup();
    render(<PlanPanel />);

    await user.click(screen.getByRole('button', { name: 'plan.pages.schedule' }));
    await user.click(screen.getByRole('button', { name: 'Load schedule' }));

    expect(screen.queryByRole('button', { name: 'Load schedule' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'plan.pages.schedule' })).toBeInTheDocument();
  });

  it('hides schedules and configuration when disabled', () => {
    render(<PlanPanel showSchedules={false} showConfiguration={false} />);

    expect(screen.queryByRole('button', { name: 'plan.pages.schedule' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'plan.pages.configuration' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'plan.pages.song' })).toBeInTheDocument();
  });

  it('follows a controlled page and reports navigation', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<PlanPanel page="text" onPageChange={onPageChange} />);

    expect(screen.getByRole('heading', { name: 'plan.pages.text' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'plan.back' }));

    expect(onPageChange).toHaveBeenCalledWith('menu');
  });
});
