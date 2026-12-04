import { UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { MAX_BPM, MAX_MUSICAL_KEY_LENGTH, SongSchema } from '@/types/schemas/song.schema';

interface EditSongBpmKeyProps {
  form: UseFormReturn<z.infer<typeof SongSchema>>;
}

export function EditSongBpmKey({ form }: Readonly<EditSongBpmKeyProps>) {
  const { t } = useTranslation('songs');

  return (
    <div className="flex flex-row gap-3">
      <FormField
        control={form.control}
        name="musicalKey"
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t('input.key')}</FormLabel>
            <FormControl>
              <Input
                {...field}
                value={field.value ?? ''}
                maxLength={MAX_MUSICAL_KEY_LENGTH}
                className="w-20"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="bpm"
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t('input.bpm')}</FormLabel>
            <FormControl>
              <Input
                {...field}
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_BPM}
                value={field.value ?? ''}
                onChange={(e) =>
                  field.onChange(e.target.value === '' ? null : e.target.valueAsNumber)
                }
                className="w-24"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}
