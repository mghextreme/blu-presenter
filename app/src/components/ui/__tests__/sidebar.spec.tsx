import { describe, it, expect, beforeEach } from 'vite-plus/test';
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
      <SidebarState />
    </SidebarProvider>,
  );

describe('SidebarProvider', () => {
  beforeEach(() => {
    document.cookie = 'sidebar_state=; max-age=0; path=/';
  });

  it('toggles with Ctrl+B and remembers the state by default', async () => {
    const user = userEvent.setup();
    renderSidebar();

    await user.keyboard('{Control>}b{/Control}');

    expect(screen.getByRole('status')).toHaveTextContent('collapsed');
    expect(document.cookie).toContain('sidebar_state=false');
  });

  it('leaves Ctrl+B to the page and forgets the state when asked to', async () => {
    const user = userEvent.setup();
    renderSidebar({ keyboardShortcut: false, persistOpenState: false });

    await user.keyboard('{Control>}b{/Control}');
    expect(screen.getByRole('status')).toHaveTextContent('expanded');

    await user.click(screen.getByRole('button'));
    expect(screen.getByRole('status')).toHaveTextContent('collapsed');
    expect(document.cookie).not.toContain('sidebar_state');
  });
});
