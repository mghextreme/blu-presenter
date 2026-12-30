import { Control } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { MultiSelect } from '@/components/ui/multi-select';
import { TagBadge } from '@/components/shared/tag-badge';
import { TagBadgeList } from '@/components/shared/tag-badge-list';
import { OptionalOrganization } from '@/components/app/organization-bar';
import { OrganizationBarFilter } from '@/components/app/organization-bar/multi-select';
import { supportedLanguagesMap } from '@/types';
import { cn } from '@/lib/utils';
import CheckIcon from '@heroicons/react/24/solid/CheckIcon';
import { SongSearchFormValues } from './song-search-form.schema';

type SongFilterFieldsProps = {
  control: Control<SongSearchFormValues>;
  tags: string[];
  /** Organizations to pick from; the organization field is hidden when omitted. */
  organizationOptions?: OptionalOrganization[];
  /** Called after the user changes any filter. */
  onFiltersChange: () => void;
};

export function SongFilterFields({
  control,
  tags,
  organizationOptions,
  onFiltersChange,
}: Readonly<SongFilterFieldsProps>) {
  const { t } = useTranslation('songs');

  const changeAndNotify =
    <T,>(onChange: (value: T) => void) =>
    (value: T) => {
      onChange(value);
      onFiltersChange();
    };

  return (
    <div className="flex flex-wrap gap-3 pt-2">
      <FormField
        control={control}
        name="languages"
        render={({ field }) => (
          <FormItem className="flex-1 min-w-40">
            <FormLabel>{t('searchInput.languages')}</FormLabel>
            <FormControl>
              <LanguageSelect selected={field.value} onChange={changeAndNotify(field.onChange)} />
            </FormControl>
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="tags"
        render={({ field }) => (
          <FormItem className="flex-1 min-w-40">
            <FormLabel>{t('searchInput.tags')}</FormLabel>
            <FormControl>
              <TagSelect
                tags={tags}
                selected={field.value}
                onChange={changeAndNotify(field.onChange)}
              />
            </FormControl>
          </FormItem>
        )}
      />
      {organizationOptions && (
        <FormField
          control={control}
          name="organizations"
          render={({ field }) => (
            <FormItem className="flex-1 min-w-40">
              <FormLabel>{t('searchInput.organizations')}</FormLabel>
              <FormControl>
                <OrganizationBarFilter
                  organizations={organizationOptions}
                  selected={field.value}
                  onOrganizationsChange={changeAndNotify(field.onChange)}
                />
              </FormControl>
            </FormItem>
          )}
        />
      )}
    </div>
  );
}

type SelectProps = {
  selected: string[];
  onChange: (values: string[]) => void;
};

function LanguageSelect({ selected, onChange }: Readonly<SelectProps>) {
  const { t } = useTranslation('songs');

  return (
    <MultiSelect
      selected={selected}
      onChange={onChange}
      options={supportedLanguagesMap}
      placeholder={t('searchInput.languagesPlaceholder')}
      searchText={t('searchInput.languagesSearch')}
      emptyText={t('searchInput.languagesEmpty')}
      summaryRenderFunction={(options, placeholder) =>
        options.length === 0 ? (
          <span className="truncate">{placeholder}</span>
        ) : (
          <div className="flex flex-row gap-x-2">
            {options.map((option) => (
              <option.icon key={option.value} />
            ))}
          </div>
        )
      }
      itemRenderFunction={(option, isSelected) => (
        <>
          <option.icon className="h-4 w-4 me-2" />
          {t('language.' + option.label)}
          <CheckIcon className={cn('ml-auto h-4 w-4', isSelected ? 'opacity-100' : 'opacity-0')} />
        </>
      )}
    />
  );
}

function TagSelect({ tags, selected, onChange }: Readonly<SelectProps & { tags: string[] }>) {
  const { t } = useTranslation('songs');

  return (
    <MultiSelect
      selected={selected}
      onChange={onChange}
      options={tags.map((tag) => ({ value: tag, label: tag }))}
      placeholder={t('searchInput.tagsPlaceholder')}
      searchText={t('searchInput.tagsSearch')}
      emptyText={t('searchInput.tagsEmpty')}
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
          <CheckIcon className={cn('ml-auto h-4 w-4', isSelected ? 'opacity-100' : 'opacity-0')} />
        </>
      )}
    />
  );
}
