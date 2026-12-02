import { describe, it, expect, vi, beforeEach } from 'vite-plus/test';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { render } from '@/test/test-utils';
import { ApiError, IOrganization } from '@/types';

import { SendToOrganizationDialog } from '../send-to-organization-dialog';

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock('sonner', () => ({ toast }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

describe('SendToOrganizationDialog', () => {
  const user = userEvent.setup({ pointerEventsCheck: 0 });
  const onCopy = vi.fn();
  const onMove = vi.fn();
  let organizations: IOrganization[];

  beforeEach(() => {
    vi.clearAllMocks();
    onCopy.mockResolvedValue(undefined);
    onMove.mockResolvedValue(undefined);
    organizations = [
      { id: 1, name: 'Source', role: 'owner' },
      { id: 4, name: 'Target', role: 'member' },
    ];
  });

  const openDialog = async (canMove: boolean) => {
    render(
      <SendToOrganizationDialog
        itemName="My item"
        sourceOrgId={1}
        targetOrganizations={organizations}
        canMove={canMove}
        onCopy={onCopy}
        onMove={onMove}
      />,
    );
    await user.click(screen.getByTitle('sendToOrganization.action'));
  };

  const pickTarget = async () => {
    await user.click(screen.getByRole('combobox'));
    await user.click(screen.getByRole('option', { name: 'Target' }));
  };

  const optionNames = () => screen.getAllByRole('option').map((option) => option.textContent);

  it('copies by default', async () => {
    await openDialog(true);
    await pickTarget();
    await user.click(screen.getByText('sendToOrganization.confirm'));

    await vi.waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith('sendToOrganization.copySuccess'),
    );
    expect(onCopy).toHaveBeenCalledWith(4, 1);
    expect(onMove).not.toHaveBeenCalled();
  });

  it('moves when the switch is on', async () => {
    await openDialog(true);
    await user.click(screen.getByRole('switch', { name: 'sendToOrganization.moveLabel' }));
    await pickTarget();
    await user.click(screen.getByText('sendToOrganization.confirm'));

    await vi.waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith('sendToOrganization.moveSuccess'),
    );
    expect(onMove).toHaveBeenCalledWith(4, 1);
    expect(onCopy).not.toHaveBeenCalled();
  });

  it('offers the source organization only when copying', async () => {
    await openDialog(true);
    await user.click(screen.getByRole('combobox'));
    expect(optionNames()).toEqual(['Source', 'Target']);
    await user.keyboard('{Escape}');

    await user.click(screen.getByRole('switch', { name: 'sendToOrganization.moveLabel' }));
    await user.click(screen.getByRole('combobox'));
    expect(optionNames()).toEqual(['Target']);
  });

  it('hides the move switch when the user cannot move', async () => {
    await openDialog(false);

    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  });

  it('labels an unnamed organization without renaming it', async () => {
    organizations = [{ id: 5, role: 'member' }];

    await openDialog(false);
    await user.click(screen.getByRole('combobox'));

    expect(
      screen.getByRole('option', { name: 'sendToOrganization.defaultName' }),
    ).toBeInTheDocument();
    expect(organizations[0].name).toBeUndefined();
  });

  it("shows the API's error message when the move fails", async () => {
    onMove.mockRejectedValue(
      new ApiError(403, 'API Error: 403', new Response(JSON.stringify({ message: 'Nope' }))),
    );

    await openDialog(true);
    await user.click(screen.getByRole('switch', { name: 'sendToOrganization.moveLabel' }));
    await pickTarget();
    await user.click(screen.getByText('sendToOrganization.confirm'));

    await vi.waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('sendToOrganization.moveError', {
        description: 'Nope',
      }),
    );
  });
});
