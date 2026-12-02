import { describe, it, expect, vi, beforeEach } from 'vite-plus/test';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { render } from '@/test/test-utils';

import { SendThemeToOrganization } from '../send-theme-to-organization';

const authState = vi.hoisted(() => ({ organizations: [] as any[] }));
const themesService = vi.hoisted(() => ({
  copyToOrganization: vi.fn(),
  moveToOrganization: vi.fn(),
}));

vi.mock('@/hooks/useAuth', () => ({ useAuth: () => authState }));
vi.mock('@/hooks/useServices', () => ({ useServices: () => ({ themesService }) }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

describe('SendThemeToOrganization', () => {
  const user = userEvent.setup({ pointerEventsCheck: 0 });

  beforeEach(() => {
    vi.clearAllMocks();
    themesService.copyToOrganization.mockResolvedValue(undefined);
    themesService.moveToOrganization.mockResolvedValue(undefined);
    authState.organizations = [
      { id: 1, name: 'Source', role: 'owner' },
      { id: 2, name: 'Themes off', role: 'admin', disabledFeatures: ['themes'] },
      { id: 3, name: 'Guest only', role: 'guest' },
      { id: 4, name: 'Target', role: 'member', disabledFeatures: ['sessions'] },
    ];
  });

  const openDialog = async () => {
    render(<SendThemeToOrganization themeId={9} name="My theme" sourceOrgId={1} />);
    await user.click(screen.getByTitle('sendToOrganization.action'));
  };

  it('offers only organizations with themes enabled where the user is a member', async () => {
    await openDialog();
    await user.click(screen.getByRole('combobox'));

    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Source', 'Target']);
  });

  it('copies the theme to the selected organization', async () => {
    await openDialog();
    await user.click(screen.getByRole('combobox'));
    await user.click(screen.getByRole('option', { name: 'Target' }));
    await user.click(screen.getByText('sendToOrganization.confirm'));

    await vi.waitFor(() => expect(themesService.copyToOrganization).toHaveBeenCalledWith(9, 4, 1));
  });

  it('moves the theme when an owner turns the switch on', async () => {
    await openDialog();
    await user.click(screen.getByRole('switch'));
    await user.click(screen.getByRole('combobox'));
    await user.click(screen.getByRole('option', { name: 'Target' }));
    await user.click(screen.getByText('sendToOrganization.confirm'));

    await vi.waitFor(() => expect(themesService.moveToOrganization).toHaveBeenCalledWith(9, 4, 1));
  });

  it('does not offer moving to a member of the source organization', async () => {
    authState.organizations[0].role = 'member';

    await openDialog();

    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  });
});
