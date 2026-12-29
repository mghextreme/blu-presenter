import { createContext } from 'react';
import type { ISongWithRole, SupportedLanguage } from '@/types';
import type { OrganizationFilter } from '@/hooks/use-organization-filter';

export type SongFilterValues = {
  languages?: SupportedLanguage[];
  tags?: string[];
};

export type SongSearchOptions = SongFilterValues & {
  includeBlocks?: boolean;
  /** Replaces the active organization filter for this and the following searches. */
  organizationFilter?: OrganizationFilter;
};

export type SearchProviderState = {
  /** Languages and tags of the last search, restored from the previous visit. */
  formValues: SongFilterValues;
  /** Text of the last search, so a form mounted again shows what the results are for. */
  query?: string;
  organizationFilter: OrganizationFilter;
  search: (query: string | undefined, options: SongSearchOptions) => Promise<void>;
  setOrganizationFilter: (filter: OrganizationFilter) => Promise<void>;
  resetFilters: () => Promise<void>;
  loadMore: () => Promise<void>;
  isSearching: boolean;
  hasMore: boolean;
  /** Incremented every time the persisted filters are reset, so forms can clear their fields. */
  filtersResetAt: number;
  results: ISongWithRole[];
};

export const SearchContext = createContext<SearchProviderState>({
  formValues: {},
  organizationFilter: {},
  search: () => Promise.resolve(),
  setOrganizationFilter: () => Promise.resolve(),
  resetFilters: () => Promise.resolve(),
  loadMore: () => Promise.resolve(),
  isSearching: false,
  hasMore: false,
  filtersResetAt: 0,
  results: [],
});
