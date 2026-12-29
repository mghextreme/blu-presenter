import { describe, it, expect, beforeEach } from 'vite-plus/test';
import { STORAGE_KEYS } from '@/lib/storage-keys';

import {
  filterToSelection,
  resolveFilter,
  useOrganizationFilter,
} from '../use-organization-filter';

const orgs = [
  { id: 1, name: 'Org One' },
  { id: 2, name: 'Org Two' },
];

describe('useOrganizationFilter', () => {
  beforeEach(() => {
    useOrganizationFilter.getState().reset();
    localStorage.clear();
  });

  it('persists the filter to localStorage', () => {
    useOrganizationFilter.getState().setFilter({ organizations: [1], searchPublicArchive: true });

    expect(useOrganizationFilter.getState().organizations).toEqual([1]);
    expect(JSON.parse(localStorage.getItem('organizationFilter')!)).toMatchObject({
      state: { organizations: [1], searchPublicArchive: true },
    });
  });

  it('normalizes empty organization lists to all organizations', () => {
    useOrganizationFilter.getState().setFilter({ organizations: [] });

    expect(useOrganizationFilter.getState().organizations).toBeUndefined();
  });

  it('maps the stored filter back to a selection including the public archive', () => {
    useOrganizationFilter.getState().setFilter({ organizations: [2], searchPublicArchive: true });

    expect(filterToSelection(orgs)).toEqual([{ id: 2, name: 'Org Two' }, null]);
  });

  it('resets the filter when it references organizations the user no longer belongs to', () => {
    useOrganizationFilter
      .getState()
      .setFilter({ organizations: [1, 3], searchPublicArchive: true });

    expect(resolveFilter(orgs)).toEqual({});
    expect(useOrganizationFilter.getState().organizations).toBeUndefined();
    expect(filterToSelection(orgs)).toEqual([]);
  });
});

const restore = async (state: object, version: number) => {
  localStorage.setItem(STORAGE_KEYS.organizationFilter, JSON.stringify({ state, version }));
  await useOrganizationFilter.persist.rehydrate();
  const { organizations, searchPublicArchive } = useOrganizationFilter.getState();
  return { organizations, searchPublicArchive };
};

describe('stored organization filter', () => {
  beforeEach(() => {
    useOrganizationFilter.getState().reset();
  });

  it('clears an old "public archive" selection, which used to include all of the user\'s organizations', async () => {
    expect(await restore({ searchPublicArchive: true }, 0)).toEqual({
      organizations: undefined,
      searchPublicArchive: undefined,
    });
  });

  it('keeps old selections that name organizations', async () => {
    expect(await restore({ organizations: [3], searchPublicArchive: true }, 0)).toEqual({
      organizations: [3],
      searchPublicArchive: true,
    });
  });

  it('keeps a "public archive only" selection saved with the current meaning', async () => {
    expect(await restore({ searchPublicArchive: true }, 1)).toEqual({
      organizations: undefined,
      searchPublicArchive: true,
    });
  });
});
