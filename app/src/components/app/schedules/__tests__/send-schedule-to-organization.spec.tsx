import { describe, it, expect, vi, beforeEach } from 'vite-plus/test';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { render } from '@/test/test-utils';
import { ISchedule } from '@/types';

import { SendScheduleToOrganization } from '../send-schedule-to-organization';

const authState = vi.hoisted(() => ({ organizations: [] as any[] }));
const schedulesService = vi.hoisted(() => ({
  copyToOrganization: vi.fn(),
  moveToOrganization: vi.fn(),
}));
const usersService = vi.hoisted(() => ({
  getProfileQuery: () => ({
    queryKey: ['user', 'profile'],
    queryFn: async () => ({ id: 42, email: 'me@example.com', nickname: 'me' }),
  }),
}));

vi.mock('@/hooks/useAuth', () => ({ useAuth: () => authState }));
vi.mock('@/hooks/useServices', () => ({
  useServices: () => ({ schedulesService, usersService }),
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

describe('SendScheduleToOrganization', () => {
  const user = userEvent.setup({ pointerEventsCheck: 0 });

  const schedule = (createdBy: number): ISchedule => ({
    id: 9,
    title: 'Sunday',
    items: [],
    organization: { id: 1 },
    createdBy,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    schedulesService.copyToOrganization.mockResolvedValue(undefined);
    schedulesService.moveToOrganization.mockResolvedValue(undefined);
    authState.organizations = [
      { id: 1, name: 'Source', role: 'member' },
      { id: 2, name: 'Schedules off', role: 'admin', disabledFeatures: ['schedules'] },
      { id: 4, name: 'Target', role: 'member' },
    ];
  });

  const openDialog = async (createdBy: number) => {
    render(<SendScheduleToOrganization schedule={schedule(createdBy)} />);
    await user.click(screen.getByTitle('sendToOrganization.action'));
  };

  it('offers only organizations with schedules enabled where the user is a member', async () => {
    await openDialog(7);
    await user.click(screen.getByRole('combobox'));

    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Source', 'Target']);
  });

  it('lets a member move a schedule they created', async () => {
    await openDialog(42);
    await user.click(await screen.findByRole('switch'));
    await user.click(screen.getByRole('combobox'));
    await user.click(screen.getByRole('option', { name: 'Target' }));
    await user.click(screen.getByText('sendToOrganization.confirm'));

    await vi.waitFor(() =>
      expect(schedulesService.moveToOrganization).toHaveBeenCalledWith(9, 4, 1),
    );
  });

  it("does not offer moving someone else's schedule to a member", async () => {
    await openDialog(7);

    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  });

  it("offers moving someone else's schedule to an admin", async () => {
    authState.organizations[0].role = 'admin';

    await openDialog(7);

    expect(screen.getByRole('switch')).toBeInTheDocument();
  });
});
