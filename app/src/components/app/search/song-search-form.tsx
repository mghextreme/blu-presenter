import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useSearch } from '@/hooks/useSearch';
import { useServices } from '@/hooks/useServices';
import { useAuth } from '@/hooks/useAuth';
import { selectionFromFilter, selectionToFilter } from '@/hooks/use-organization-filter';
import { OptionalOrganization } from '@/components/app/organization-bar';
import { Form, FormControl, FormField, FormItem } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { SupportedLanguage } from '@/types';
import ArrowPathIcon from '@heroicons/react/24/solid/ArrowPathIcon';
import ChevronDownIcon from '@heroicons/react/24/solid/ChevronDownIcon';
import { songSearchFormSchema, SongSearchFormValues } from './song-search-form.schema';
import { FiltersActiveNotice } from '@/components/shared/filters-active-notice';
import { SongFilterFields } from './song-filter-fields';

type SongSearchFormProps = {
  includeBlocks?: boolean;
  autoFocus?: boolean;
  /** Adds an organization filter to the form, for screens without a page-level one. */
  showOrganizations?: boolean;
  /** Overrides whether the applied filters count as active, for screens with page-level filters. */
  filtersActive?: boolean;
  /** Overrides how the applied filters are reset. */
  onResetFilters?: () => void;
};

export function SongSearchForm({
  includeBlocks = false,
  autoFocus = false,
  showOrganizations = false,
  filtersActive,
  onResetFilters,
}: Readonly<SongSearchFormProps>) {
  const { t } = useTranslation('songs');
  const {
    formValues,
    query: lastQuery,
    organizationFilter,
    search,
    resetFilters,
    isSearching,
    filtersResetAt,
  } = useSearch();
  const { songsService } = useServices();
  const userOrganizations = useAuth((s) => s.organizations);
  const organizationOptions: OptionalOrganization[] = [...userOrganizations, null];
  const [filtersOpen, setFiltersOpen] = useState(false);

  const form = useForm<SongSearchFormValues>({
    resolver: zodResolver(songSearchFormSchema),
    defaultValues: {
      query: lastQuery ?? '',
      languages: formValues.languages ?? [],
      tags: formValues.tags ?? [],
      organizations: selectionFromFilter(organizationFilter, userOrganizations),
    },
  });

  useEffect(() => {
    if (filtersResetAt > 0) {
      form.reset({ query: '', languages: [], tags: [], organizations: [] });
    }
  }, [filtersResetAt, form]);

  const [languages, tags, organizations] = useWatch({
    control: form.control,
    name: ['languages', 'tags', 'organizations'],
  });
  const tagOrganizationIds = showOrganizations
    ? selectionToFilter(organizations).organizations
    : organizationFilter.organizations;
  const { data: availableTags = [] } = useQuery(songsService.tagsQuery(tagOrganizationIds));

  const activeFilterCount = [languages, tags, showOrganizations ? organizations : []].filter(
    (values) => values.length > 0,
  ).length;

  const appliedOrganizations = selectionFromFilter(organizationFilter, userOrganizations);
  const appliedFiltersActive =
    (formValues.languages?.length ?? 0) > 0 ||
    (formValues.tags?.length ?? 0) > 0 ||
    (showOrganizations &&
      appliedOrganizations.length > 0 &&
      appliedOrganizations.length < organizationOptions.length);

  const resetAppliedFilters = () => {
    resetFilters().catch((e) => {
      toast.error(t('error.search'), { description: e?.message || '' });
    });
  };

  const onSubmit = (values: SongSearchFormValues) => {
    search(values.query, {
      languages: values.languages as SupportedLanguage[],
      tags: values.tags,
      includeBlocks,
      organizationFilter: showOrganizations ? selectionToFilter(values.organizations) : undefined,
    }).catch((e) => {
      toast.error(t('error.search'), { description: e?.message || '' });
    });
  };

  return (
    <Form {...form}>
      <form
        onSubmit={(e) => {
          e.stopPropagation();
          void form.handleSubmit(onSubmit)(e);
        }}
        className="flex flex-col gap-2 w-full"
      >
        <div className="flex gap-3">
          <FormField
            control={form.control}
            name="query"
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormControl>
                  <Input
                    placeholder={t('searchInput.basicSearchPlaceholder')}
                    autoComplete="off"
                    autoFocus={autoFocus}
                    {...field}
                  />
                </FormControl>
              </FormItem>
            )}
          />
          <Button type="submit" disabled={isSearching}>
            {isSearching ? (
              <>
                {t('actions.searching')}
                <ArrowPathIcon className="size-4 animate-spin" />
              </>
            ) : (
              t('actions.search')
            )}
          </Button>
        </div>
        <Collapsible open={filtersOpen} onOpenChange={setFiltersOpen}>
          <div className="flex flex-wrap items-center gap-x-3">
            <CollapsibleTrigger asChild>
              <Button type="button" variant="link" size="none" className="group">
                {activeFilterCount > 0
                  ? t('searchInput.filtersWithCount', { count: activeFilterCount })
                  : t('searchInput.filters')}
                <ChevronDownIcon className="size-3 transition-transform group-data-[state=open]:rotate-180" />
              </Button>
            </CollapsibleTrigger>
            {(filtersActive ?? appliedFiltersActive) && (
              <FiltersActiveNotice onReset={onResetFilters ?? resetAppliedFilters} />
            )}
          </div>
          <CollapsibleContent>
            <SongFilterFields
              control={form.control}
              tags={availableTags}
              organizationOptions={showOrganizations ? organizationOptions : undefined}
              onFiltersChange={() => void form.handleSubmit(onSubmit)()}
            />
          </CollapsibleContent>
        </Collapsible>
      </form>
    </Form>
  );
}
