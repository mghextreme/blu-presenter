import { describe, it, expect, vi } from 'vite-plus/test';
import { screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { render } from '@/test/test-utils';
import { SidebarProvider } from '@/components/ui/sidebar';
import { AppHeaderSlotProvider } from '@/hooks/app-header-slot.provider';
import { OrganizationBar } from '@/components/app/organization-bar';

import { AppHeader } from '../app-header';

vi.mock('@/hooks/useAuth', () => {
  const state = { organizations: [], setOrganizationById: vi.fn() };
  const useAuth = Object.assign(() => state, { getState: () => state });
  return { useAuth };
});
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

const page = (
  <OrganizationBar organizations={[{ id: 1, name: 'Church' }]}>
    <button>Add song</button>
  </OrganizationBar>
);

describe('AppHeader', () => {
  it('shows the page toolbar inside the header', () => {
    render(
      <MemoryRouter>
        <SidebarProvider>
          <AppHeaderSlotProvider>
            <AppHeader />
            <main>{page}</main>
          </AppHeaderSlotProvider>
        </SidebarProvider>
      </MemoryRouter>,
    );

    const header = screen.getByRole('button', { name: 'menu.toggle' }).closest('header');
    expect(header).toContainElement(screen.getByRole('button', { name: 'Add song' }));
    expect(header).toContainElement(screen.getByText('Church'));
  });

  it('keeps the page toolbar in the page when there is no app header', () => {
    render(<main>{page}</main>);

    expect(screen.getByRole('main')).toContainElement(
      screen.getByRole('button', { name: 'Add song' }),
    );
  });
});
