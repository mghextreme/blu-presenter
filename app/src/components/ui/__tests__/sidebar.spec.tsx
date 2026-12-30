import { describe, it, expect, beforeEach, afterEach } from 'vite-plus/test';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { render } from '@/test/test-utils';
import { SidebarProvider, SidebarTrigger, useSidebar } from '../sidebar';

function SidebarState() {
  const { state } = useSidebar();
  return <output>{state}</output>;
}

const renderSidebar = (props: Parameters<typeof SidebarProvider>[0] = {}) =>
  render(
    <SidebarProvider {...props}>
      <SidebarTrigger />
      <input aria-label="notes" />
      <SidebarState />
    </SidebarProvider>,
  );

const claimCtrlB = (event: KeyboardEvent) => {
  if (event.ctrlKey && event.key === 'b') event.preventDefault();
};

describe('SidebarProvider', () => {
  beforeEach(() => {
    document.cookie = 'sidebar_state=; max-age=0; path=/';
  });
  afterEach(() => {
    document.removeEventListener('keydown', claimCtrlB);
  });

  it('toggles with Ctrl+B and remembers the state by default', async () => {
    const user = userEvent.setup();
    renderSidebar();

    await user.keyboard('{Control>}b{/Control}');

    expect(screen.getByRole('status')).toHaveTextContent('collapsed');
    expect(document.cookie).toContain('sidebar_state=false');
  });

  it('leaves Ctrl+B to a page shortcut that already handled it', async () => {
    const user = userEvent.setup();
    document.addEventListener('keydown', claimCtrlB);
    renderSidebar();

    await user.keyboard('{Control>}b{/Control}');

    expect(screen.getByRole('status')).toHaveTextContent('expanded');
  });

  it('ignores Ctrl+B while typing in a field', async () => {
    const user = userEvent.setup();
    renderSidebar();

    await user.click(screen.getByLabelText('notes'));
    await user.keyboard('{Control>}b{/Control}');

    expect(screen.getByRole('status')).toHaveTextContent('expanded');
  });

  it('forgets the open state when asked to', async () => {
    const user = userEvent.setup();
    renderSidebar({ persistOpenState: false });

    await user.click(screen.getByRole('button'));

    expect(screen.getByRole('status')).toHaveTextContent('collapsed');
    expect(document.cookie).not.toContain('sidebar_state');
  });
});
