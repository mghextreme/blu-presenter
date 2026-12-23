import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useSearch } from '@/hooks/useSearch';
import { useServices } from '@/hooks/useServices';
import { useOrganizationFilter } from '@/hooks/use-organization-filter';
import { TagBadge } from '@/components/shared/tag-badge';
import { TagBadgeList } from '@/components/shared/tag-badge-list';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { MultiSelect } from '@/components/ui/multi-select';
import { SupportedLanguage, supportedLanguagesMap } from '@/types';
import ArrowPathIcon from '@heroicons/react/24/solid/ArrowPathIcon';
import CheckIcon from '@heroicons/react/24/solid/CheckIcon';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const advancedSearchFormSchema = z.object({
  query: z.string().optional(),
  languages: z.array(z.string().min(2).max(2)).optional(),
  tags: z.array(z.string()).optional(),
});

interface AdvancedSearchFormProps {
  includeBlocks?: boolean;
  autoFocus?: boolean;
}

export function AdvancedSearchForm({
  includeBlocks = false,
  autoFocus = false,
}: Readonly<AdvancedSearchFormProps>) {
  const { t } = useTranslation('songs');
  const { formValues, advancedSearch, isSearching, filtersResetAt } = useSearch();
  const { songsService } = useServices();
  const filteredOrganizations = useOrganizationFilter((state) => state.organizations);
  const { data: tags = [] } = useQuery(songsService.tagsQuery(filteredOrganizations));
  const tagOptions = tags.map((tag) => ({ value: tag, label: tag }));

  const form = useForm<z.infer<typeof advancedSearchFormSchema>>({
    resolver: zodResolver(advancedSearchFormSchema),
    defaultValues: {
      query: '',
      languages: formValues.languages || [],
      tags: formValues.tags || [],
    },
  });

  useEffect(() => {
    if (filtersResetAt > 0) {
      form.reset({ query: '', languages: [], tags: [] });
    }
  }, [filtersResetAt, form]);

  const onSubmit = async (values: z.infer<typeof advancedSearchFormSchema>) => {
    advancedSearch(values.query, {
      languages: values.languages as SupportedLanguage[],
      tags: values.tags,
      includeBlocks,
    }).catch((e) => {
      toast.error(t('error.search'), {
        description: e?.message || '',
      });
    });
  };

  return (
    <Form {...form}>
      <form
        onSubmit={(e) => {
          e.stopPropagation();
          void form.handleSubmit(onSubmit)(e);
        }}
        className="flex w-full flex-wrap flex-col sm:flex-row space-x-2 space-y-2 items-stretch"
      >
        <FormField
          control={form.control}
          name="query"
          render={({ field }) => (
            <FormItem className="flex-1 min-w-48">
              <FormLabel>{t('searchInput.query')}</FormLabel>
              <FormControl>
                <Input autoFocus={autoFocus} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        ></FormField>

        <FormField
          control={form.control}
          name="languages"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('searchInput.languages')}</FormLabel>
              <FormControl>
                <MultiSelect
                  selected={field.value?.map((x) => x.toString()) || []}
                  onChange={field.onChange}
                  options={supportedLanguagesMap}
                  placeholder={t('searchInput.languagesPlaceholder')}
                  searchText={t('searchInput.languagesSearch')}
                  emptyText={t('searchInput.languagesEmpty')}
                  className="min-w-32"
                  summaryRenderFunction={(options, placeholder) => {
                    if (options.length === 0) {
                      return <span className="truncate">{placeholder}</span>;
                    }

                    return (
                      <div className="flex flex-row gap-x-2">
                        {options.map((option) => (
                          <option.icon key={option.value} />
                        ))}
                      </div>
                    );
                  }}
                  itemRenderFunction={(option, isSelected) => (
                    <>
                      <option.icon className="h-4 w-4 me-2" />
                      {t('language.' + option.label)}
                      <CheckIcon
                        className={cn('ml-auto h-4 w-4', isSelected ? 'opacity-100' : 'opacity-0')}
                      />
                    </>
                  )}
                ></MultiSelect>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        ></FormField>

        <FormField
          control={form.control}
          name="tags"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('searchInput.tags')}</FormLabel>
              <FormControl>
                <MultiSelect
                  selected={field.value || []}
                  onChange={field.onChange}
                  options={tagOptions}
                  placeholder={t('searchInput.tagsPlaceholder')}
                  searchText={t('searchInput.tagsSearch')}
                  emptyText={t('searchInput.tagsEmpty')}
                  className="min-w-32 max-w-64"
                  summaryRenderFunction={(options, placeholder) =>
                    options.length === 0 ? (
                      <span className="truncate">{placeholder}</span>
                    ) : (
                      <TagBadgeList tags={options.map((option) => option.value)} max={2} />
                    )
                  }
                  itemRenderFunction={(option, isSelected) => (
                    <>
                      <TagBadge tag={option.value} />
                      <CheckIcon
                        className={cn('ml-auto h-4 w-4', isSelected ? 'opacity-100' : 'opacity-0')}
                      />
                    </>
                  )}
                ></MultiSelect>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        ></FormField>

        <div className="flex flex-col ms-auto me-0">
          <FormLabel>&nbsp;</FormLabel>
          <Button className="flex-0 mt-2" type="submit" disabled={isSearching}>
            {isSearching ? (
              <>
                {t('actions.searching')}
                <ArrowPathIcon className="size-4 ms-2 animate-spin"></ArrowPathIcon>
              </>
            ) : (
              <span>{t('actions.search')}</span>
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}
