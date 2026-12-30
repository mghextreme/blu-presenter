import { describe, it, expect, vi, beforeEach, afterEach } from 'vite-plus/test';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { queryOptions } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { render } from '@/test/test-utils';
import { SidebarProvider } from '@/components/ui/sidebar';
import { AppHeader } from '@/components/app/app-header';
import { IOrganization } from '@/types';

import { AppSidebar } from '../app-sidebar';

const auth = vi.hoisted(() => ({
  user: { email: 'ana@example.com' },
  organizations: [] as IOrganization[],
  signOut: vi.fn(),
}));

vi.mock('@/hooks/useAuth', () => ({ useAuth: () => auth }));
vi.mock('@/hooks/useServices', () => ({
  useServices: () => ({
    authService: { signOut: vi.fn() },
    usersService: {
      getProfileQuery: () =>
        queryOptions({ queryKey: ['user', 'profile'], queryFn: async () => ({ nickname: 'Ana' }) }),
    },
  }),
}));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { resolvedLanguage: 'en', changeLanguage: vi.fn() },
  }),
}));

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <SidebarProvider>
        <AppSidebar />
        <AppHeader />
      </SidebarProvider>
    </MemoryRouter>,
  );

const setViewportWidth = (width: number) => {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
};

describe('AppSidebar', () => {
  beforeEach(() => {
    auth.organizations = [{ id: 1, name: 'Church', role: 'member' }];
    setViewportWidth(1280);
  });

  afterEach(() => {
    setViewportWidth(1024);
  });

  it('marks the section of the current page', () => {
    renderAt('/app/songs/12/edit');

    expect(screen.getByRole('link', { name: 'menu.songs' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'menu.home' })).not.toHaveAttribute('aria-current');
  });

  it('marks home only on the home page itself', () => {
    renderAt('/app');

    expect(screen.getByRole('link', { name: 'menu.home' })).toHaveAttribute('aria-current', 'page');
  });

  it('disables sessions for members who are not admin anywhere', () => {
    renderAt('/app');

    expect(screen.queryByRole('link', { name: 'menu.sessions' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'menu.sessions' })).toBeDisabled();
  });

  it('links to sessions for admins', () => {
    auth.organizations = [{ id: 1, name: 'Church', role: 'admin' }];
    renderAt('/app');

    expect(screen.getByRole('link', { name: 'menu.sessions' })).toHaveAttribute(
      'href',
      '/app/sessions',
    );
  });

  it('shows the signed-in user', async () => {
    renderAt('/app');

    expect(await screen.findByText('Ana')).toBeInTheDocument();
    expect(screen.getByText('ana@example.com')).toBeInTheDocument();
  });

  it('lists the language and theme choices in the user menu on phones, where a submenu has no room', async () => {
    const user = userEvent.setup();
    setViewportWidth(340);
    renderAt('/app');

    await user.click(screen.getByRole('button', { name: 'menu.toggle' }));
    await user.click(await screen.findByText('Ana'));

    expect(screen.getByRole('menuitemradio', { name: 'theme.dark' })).toBeInTheDocument();
    expect(screen.getByRole('menuitemradio', { name: /English/ })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'theme.title' })).not.toBeInTheDocument();
  });

  it('keeps the language and theme submenus on wider screens', async () => {
    const user = userEvent.setup();
    renderAt('/app');

    await user.click(await screen.findByText('Ana'));

    expect(screen.getByRole('menuitem', { name: 'theme.title' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitemradio', { name: 'theme.dark' })).not.toBeInTheDocument();
  });

  it('opens as a drawer on phones and closes after choosing a page', async () => {
    const user = userEvent.setup();
    setViewportWidth(390);
    renderAt('/app');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'menu.toggle' }));
    expect(screen.getByRole('dialog', { name: 'menu.navigation' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'menu.songs' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
