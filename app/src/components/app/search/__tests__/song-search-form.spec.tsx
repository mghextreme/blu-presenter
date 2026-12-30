import { describe, it, expect, vi, beforeEach } from 'vite-plus/test';
import userEvent from '@testing-library/user-event';
import { queryOptions } from '@tanstack/react-query';
import { render, screen } from '@/test/test-utils';
import { SearchContext, SearchProviderState } from '@/hooks/search.context';
import { useAuth } from '@/hooks/useAuth';
import { IOrganization } from '@/types';
import { SongSearchForm } from '../song-search-form';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { count?: number }) =>
      options?.count === undefined ? key : `${key}:${options.count}`,
    i18n: { language: 'en' },
  }),
}));

const songsService = {
  tagsQuery: () => queryOptions({ queryKey: ['songs', 'tags'], queryFn: () => ['Christmas'] }),
};
vi.mock('@/hooks/useServices', () => ({ useServices: () => ({ songsService }) }));

const search = vi.fn(() => Promise.resolve());
const resetFilters = vi.fn(() => Promise.resolve());

function renderForm(
  props: Parameters<typeof SongSearchForm>[0],
  state: Partial<SearchProviderState> = {},
) {
  const value: SearchProviderState = {
    formValues: {},
    organizationFilter: {},
    search,
    setOrganizationFilter: () => Promise.resolve(),
    resetFilters,
    loadMore: () => Promise.resolve(),
    isSearching: false,
    hasMore: false,
    filtersResetAt: 0,
    results: [],
    ...state,
  };
  return render(
    <SearchContext.Provider value={value}>
      <SongSearchForm {...props} />
    </SearchContext.Provider>,
  );
}

beforeEach(() => {
  search.mockClear();
  resetFilters.mockClear();
  useAuth.setState({ organizations: [{ id: 7, name: 'Church' } as IOrganization] });
});

describe('SongSearchForm', () => {
  it('keeps the filters hidden until the user opens them', async () => {
    const user = userEvent.setup();
    renderForm({});

    expect(screen.queryByText('searchInput.languages')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'searchInput.filters' }));

    expect(screen.getByText('searchInput.languages')).toBeInTheDocument();
    expect(screen.getByText('searchInput.tags')).toBeInTheDocument();
    expect(screen.queryByText('searchInput.organizations')).not.toBeInTheDocument();
  });

  it('shows the query of the results it opens on', () => {
    renderForm({}, { query: 'grace' });

    expect(screen.getByPlaceholderText('searchInput.basicSearchPlaceholder')).toHaveValue('grace');
  });

  it('searches with the query and the restored languages', async () => {
    const user = userEvent.setup();
    renderForm({ includeBlocks: true }, { formValues: { languages: ['en'] } });

    expect(screen.getByRole('button', { name: 'searchInput.filtersWithCount:1' })).toBeVisible();

    await user.type(screen.getByPlaceholderText('searchInput.basicSearchPlaceholder'), 'grace');
    await user.click(screen.getByRole('button', { name: 'actions.search' }));

    expect(search).toHaveBeenCalledWith('grace', {
      languages: ['en'],
      tags: [],
      includeBlocks: true,
      organizationFilter: undefined,
    });
  });

  it('offers and sends its own organization filter when asked to', async () => {
    const user = userEvent.setup();
    renderForm({ showOrganizations: true }, { organizationFilter: { organizations: [7] } });

    await user.click(screen.getByRole('button', { name: 'searchInput.filtersWithCount:1' }));
    expect(screen.getByText('searchInput.organizations')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'actions.search' }));

    expect(search).toHaveBeenCalledWith(
      '',
      expect.objectContaining({
        organizationFilter: { organizations: [7], searchPublicArchive: false },
      }),
    );
  });

  it('tells when applied filters are active and resets them', async () => {
    const user = userEvent.setup();
    renderForm({ showOrganizations: true }, { organizationFilter: { organizations: [7] } });

    await user.click(screen.getByRole('button', { name: 'filters.reset' }));

    expect(screen.getByText('filters.active')).toBeInTheDocument();
    expect(resetFilters).toHaveBeenCalled();
  });

  it('does not tell about filters when none are applied', () => {
    renderForm({ showOrganizations: true });

    expect(screen.queryByText('filters.active')).not.toBeInTheDocument();
  });

  it('uses the page-level filter state and reset when given', async () => {
    const user = userEvent.setup();
    const onResetFilters = vi.fn();
    renderForm({ filtersActive: true, onResetFilters });

    await user.click(screen.getByRole('button', { name: 'filters.reset' }));

    expect(onResetFilters).toHaveBeenCalled();
    expect(resetFilters).not.toHaveBeenCalled();
  });

  it('searches as soon as a filter changes', async () => {
    const user = userEvent.setup();
    renderForm({});

    await user.type(screen.getByPlaceholderText('searchInput.basicSearchPlaceholder'), 'grace');
    await user.click(screen.getByRole('button', { name: 'searchInput.filters' }));
    await user.click(screen.getByText('searchInput.languagesPlaceholder'));
    await user.click(screen.getByRole('option', { name: /language.english/ }));

    expect(search).toHaveBeenCalledWith('grace', expect.objectContaining({ languages: ['en'] }));
  });
});
