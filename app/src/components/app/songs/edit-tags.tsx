import { useQuery } from '@tanstack/react-query';
import { UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { TagsInput } from '@/components/shared/tags-input';
import { useServices } from '@/hooks/useServices';
import { MAX_TAG_LENGTH, MAX_TAGS, SongSchema } from '@/types/schemas/song.schema';

interface EditSongTagsProps {
  form: UseFormReturn<z.infer<typeof SongSchema>>;
  organizationId?: number;
}

export function EditSongTags({ form, organizationId }: Readonly<EditSongTagsProps>) {
  const { t } = useTranslation('songs');
  const { songsService } = useServices();
  const { data: organizationTags = [] } = useQuery({
    ...songsService.tagsQuery(organizationId ? [organizationId] : []),
    enabled: !!organizationId,
  });

  return (
    <FormField
      control={form.control}
      name="tags"
      render={({ field }) => (
        <FormItem>
          <FormLabel>{t('input.tags')}</FormLabel>
          <FormControl>
            <TagsInput
              value={field.value ?? []}
              onChange={field.onChange}
              suggestions={organizationTags}
              maxTags={MAX_TAGS}
              maxTagLength={MAX_TAG_LENGTH}
              labels={{
                add: t('input.tagsAdd'),
                search: t('input.tagsSearch'),
                empty: t('input.tagsEmpty'),
                create: (tag) => t('input.tagsCreate', { tag }),
                remove: (tag) => t('input.tagsRemove', { tag }),
              }}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
