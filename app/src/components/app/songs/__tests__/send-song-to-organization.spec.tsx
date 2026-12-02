import { describe, it, expect, vi, beforeEach } from 'vite-plus/test';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { render } from '@/test/test-utils';

import { SendSongToOrganization } from '../send-song-to-organization';

const authState = vi.hoisted(() => ({ organizations: [] as any[] }));
const songsService = vi.hoisted(() => ({
  copyToOrganization: vi.fn(),
  moveToOrganization: vi.fn(),
}));

vi.mock('@/hooks/useAuth', () => ({ useAuth: () => authState }));
vi.mock('@/hooks/useServices', () => ({ useServices: () => ({ songsService }) }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

describe('SendSongToOrganization', () => {
  const user = userEvent.setup({ pointerEventsCheck: 0 });

  beforeEach(() => {
    vi.clearAllMocks();
    songsService.copyToOrganization.mockResolvedValue(undefined);
    songsService.moveToOrganization.mockResolvedValue(undefined);
    authState.organizations = [
      { id: 1, name: 'Source', role: 'admin' },
      { id: 3, name: 'Guest only', role: 'guest' },
      { id: 4, name: 'Target', role: 'member' },
    ];
  });

  const openDialog = async () => {
    render(<SendSongToOrganization songId={9} title="My song" sourceOrgId={1} />);
    await user.click(screen.getByTitle('sendToOrganization.action'));
  };

  const sendToTarget = async () => {
    await user.click(screen.getByRole('combobox'));
    await user.click(screen.getByRole('option', { name: 'Target' }));
    await user.click(screen.getByText('sendToOrganization.confirm'));
  };

  it('offers only organizations where the user is a member', async () => {
    await openDialog();
    await user.click(screen.getByRole('combobox'));

    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Source', 'Target']);
  });

  it('copies the song to the selected organization', async () => {
    await openDialog();
    await sendToTarget();

    await vi.waitFor(() => expect(songsService.copyToOrganization).toHaveBeenCalledWith(9, 4, 1));
  });

  it('moves the song when an admin turns the switch on', async () => {
    await openDialog();
    await user.click(screen.getByRole('switch'));
    await sendToTarget();

    await vi.waitFor(() => expect(songsService.moveToOrganization).toHaveBeenCalledWith(9, 4, 1));
  });

  it('does not offer moving to a member of the source organization', async () => {
    authState.organizations[0].role = 'member';

    await openDialog();

    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  });
});
