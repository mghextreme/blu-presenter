import { forwardRef, ReactNode, useImperativeHandle, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';

import { ILanguage, supportedLanguagesMap } from '@/types';
import { useServices } from '@/hooks/useServices';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Link, useNavigate } from 'react-router';
import ArrowPathIcon from '@heroicons/react/24/solid/ArrowPathIcon';
import { useTranslation } from 'react-i18next';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import ChevronDownIcon from '@heroicons/react/24/solid/ChevronDownIcon';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import CheckIcon from '@heroicons/react/24/solid/CheckIcon';
import { TFunction } from 'i18next';
import { SongEditor, SongEditorHandle } from '@/components/app/songs/song-editor';
import { MAX_NOTES_LENGTH, SongSchema } from '@/types/schemas/song.schema';
import { toast } from 'sonner';
import { z } from 'zod';
import { EditSongReferences } from '@/components/app/songs/edit-references';
import { EditSongBpmKey } from '@/components/app/songs/edit-bpm-key';
import { EditSongTags } from '@/components/app/songs/edit-tags';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { capitalizeText } from '@/lib/songs';

function LanguageAndIcon({
  t,
  language,
}: Readonly<{ t: TFunction; language: ILanguage['value'] }>) {
  const lang = supportedLanguagesMap.find((lang) => lang.value === language);
  if (!lang) return null;

  const Icon = lang.icon;
  return (
    <>
      <Icon className="h-4 w-4 me-2" />
      {t('language.' + lang.label)}
    </>
  );
}

interface EditSongFormProps {
  edit?: boolean;
  formValues?: z.infer<typeof SongSchema>;
  organizationId?: number;
  additionalSubmitButtons?: ReactNode;
}

export interface EditSongFormHandle {
  getFormValues: () => z.infer<typeof SongSchema>;
  getLastFocusedBlock: () => number;
  getLastFocusedLine: () => number;
}

export const EditSongForm = forwardRef<EditSongFormHandle, EditSongFormProps>(
  (
    {
      edit = true,
      formValues,
      organizationId,
      additionalSubmitButtons = null,
    }: Readonly<EditSongFormProps>,
    ref,
  ) => {
    if (edit && (!formValues || !formValues.id)) {
      return null;
    }

    return (
      <EditSongFormContent
        edit={edit}
        formValues={formValues}
        organizationId={organizationId}
        additionalSubmitButtons={additionalSubmitButtons}
        ref={ref}
      />
    );
  },
);

const UPPERCASE_BLOCKS_WARNING_THRESHOLD = 3;

/** The API takes null, not an empty string, for a cleared key or notes. */
function toSongPayload(values: z.infer<typeof SongSchema>) {
  return {
    ...values,
    musicalKey: values.musicalKey || null,
    notes: values.notes || null,
  };
}

function hasTooManyUppercaseBlocks(blocks: z.infer<typeof SongSchema>['blocks']): boolean {
  let uppercaseCount = 0;
  for (const block of blocks ?? []) {
    const lyricsLines = block?.lines?.filter((line) => line.type === 'lyrics') ?? [];
    const blockText = lyricsLines
      .map((line) => line.content)
      .join('\n')
      .trim();
    if (!blockText) continue;

    if (blockText === blockText.toUpperCase()) {
      uppercaseCount++;
    }

    if (uppercaseCount >= UPPERCASE_BLOCKS_WARNING_THRESHOLD) {
      return true;
    }
  }

  return false;
}

const EditSongFormContent = forwardRef<EditSongFormHandle, EditSongFormProps>(
  (
    {
      edit = true,
      formValues,
      organizationId,
      additionalSubmitButtons = null,
    }: Readonly<EditSongFormProps>,
    ref,
  ) => {
    const { t } = useTranslation('songs');

    const navigate = useNavigate();

    const { songsService } = useServices();

    const lastFocusedBlockRef = useRef<number>(0);
    const lastFocusedLineRef = useRef<number>(0);
    const songEditorRef = useRef<SongEditorHandle>(null);

    const form = useForm<z.infer<typeof SongSchema>>({
      resolver: zodResolver(SongSchema),
      defaultValues: formValues,
    });

    const saveSong = useMutation({
      mutationFn: ({
        values,
        organizationId,
      }: {
        values: z.infer<typeof SongSchema>;
        organizationId: number;
      }) =>
        edit
          ? songsService.update(values.id, toSongPayload(values), organizationId)
          : songsService.add(toSongPayload(values), organizationId),
      onSuccess: (savedSong) => navigate(`/app/songs/${savedSong?.id}/view`),
      onError: (err) => {
        console.error(err);
        toast.error(t('error.save'));
      },
    });

    const onSubmit = (values: z.infer<typeof SongSchema>) => {
      if (hasUppercaseWarning && !ignoreWarning) return;
      if (!organizationId) return;
      saveSong.mutate({ values, organizationId });
    };

    useImperativeHandle(ref, () => {
      return {
        getFormValues() {
          return form.getValues();
        },
        getLastFocusedBlock() {
          return lastFocusedBlockRef.current;
        },
        getLastFocusedLine() {
          return lastFocusedLineRef.current;
        },
      };
    });

    const [ignoreWarning, setIgnoreWarning] = useState<boolean>(false);
    const watchedBlocks = useWatch({ control: form.control, name: 'blocks' });
    const hasUppercaseWarning = hasTooManyUppercaseBlocks(watchedBlocks);
    const [openLanguageSelector, setOpenLanguageSelector] = useState<boolean>(false);
    const languageListId = 'song-language-selector-list';

    const autoFixUppercase = () => {
      const blocks = form.getValues('blocks');
      for (let i = 0; i < blocks.length; i++) {
        const lines = blocks[i]?.lines ?? [];
        const updatedLines = lines.map((line) => {
          if (line.type !== 'lyrics') return line;
          const trimmed = line.content.trimEnd();
          if (trimmed.length === 0) return line;
          return { ...line, content: capitalizeText(trimmed) };
        });
        blocks[i] = { ...blocks[i], lines: updatedLines };
        form.setValue(`blocks.${i}.lines`, updatedLines);
      }

      songEditorRef.current?.loadBlocks(blocks);
    };

    return (
      <Form {...form}>
        <div className="@container">
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-3 @3xl:flex-row"
          >
            <div className="min-w-0 space-y-3 flex-1">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('input.title')}</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              ></FormField>

              <FormField
                control={form.control}
                name="artist"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('input.artist')}</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              ></FormField>

              <FormField
                control={form.control}
                name="language"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>{t('input.language')}</FormLabel>
                    <Popover open={openLanguageSelector} onOpenChange={setOpenLanguageSelector}>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={openLanguageSelector}
                            aria-controls={languageListId}
                            className={cn('justify-start', !field.value && 'text-muted-foreground')}
                          >
                            <LanguageAndIcon t={t} language={field.value!} />
                            <ChevronDownIcon className="opacity-50 ms-auto me-0" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="p-0">
                        <Command>
                          <CommandInput placeholder={t('language.search')} className="h-9" />
                          <CommandList id={languageListId}>
                            <CommandEmpty>{t('language.notFound')}</CommandEmpty>
                            <CommandGroup>
                              {supportedLanguagesMap.map((language) => (
                                <CommandItem
                                  value={language.label}
                                  key={language.value}
                                  onSelect={() => {
                                    form.setValue('language', language.value);
                                    setOpenLanguageSelector(false);
                                  }}
                                >
                                  <LanguageAndIcon t={t} language={language.value} />
                                  <CheckIcon
                                    className={cn(
                                      'ml-auto',
                                      language.value === field.value ? 'opacity-100' : 'opacity-0',
                                    )}
                                  />
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="references"
                render={() => (
                  <FormItem>
                    <FormLabel>{t('input.references')}</FormLabel>
                    <EditSongReferences form={form} />
                    <FormMessage />
                  </FormItem>
                )}
              ></FormField>

              <EditSongTags form={form} organizationId={organizationId} />

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('input.notes')}</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        value={field.value ?? ''}
                        maxLength={MAX_NOTES_LENGTH}
                        placeholder={t('input.notesPlaceholder')}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              ></FormField>

              {/* Stacked columns would put these halfway down the form, before the parts. */}
              <div className="hidden space-y-3 @3xl:block">
                <SubmitButtons
                  t={t}
                  edit={edit}
                  isLoading={saveSong.isPending}
                  additionalSubmitButtons={additionalSubmitButtons}
                  hasUppercaseWarning={hasUppercaseWarning}
                  ignoreWarning={ignoreWarning}
                  setIgnoreWarning={setIgnoreWarning}
                  autoFixUppercase={autoFixUppercase}
                  idSuffix="left"
                />
              </div>
            </div>

            <div className="flex flex-col items-stretch min-w-0 space-y-3 flex-1">
              <EditSongBpmKey form={form} />

              <SongEditor
                ref={songEditorRef}
                form={form}
                onCursorFocus={(block, line) => {
                  lastFocusedBlockRef.current = block;
                  lastFocusedLineRef.current = line;
                }}
              />

              <SubmitButtons
                t={t}
                edit={edit}
                isLoading={saveSong.isPending}
                additionalSubmitButtons={additionalSubmitButtons}
                hasUppercaseWarning={hasUppercaseWarning}
                ignoreWarning={ignoreWarning}
                setIgnoreWarning={setIgnoreWarning}
                autoFixUppercase={autoFixUppercase}
                idSuffix="right"
              />
            </div>
          </form>
        </div>
      </Form>
    );
  },
);

EditSongForm.displayName = 'EditSongForm';
EditSongFormContent.displayName = 'EditSongFormContent';

function SubmitButtons({
  t,
  edit,
  isLoading,
  hasUppercaseWarning,
  additionalSubmitButtons,
  ignoreWarning,
  setIgnoreWarning,
  autoFixUppercase,
  idSuffix,
}: Readonly<{
  t: TFunction;
  edit?: boolean;
  isLoading?: boolean;
  hasUppercaseWarning?: boolean;
  additionalSubmitButtons?: ReactNode;
  ignoreWarning: boolean;
  setIgnoreWarning: (value: boolean) => void;
  autoFixUppercase: () => void;
  idSuffix: string;
}>) {
  const checkboxId = `ignore-uppercase-${idSuffix}`;
  return (
    <>
      {hasUppercaseWarning && (
        <div>
          <Alert variant="warning">
            <AlertTitle>{t('warning.uppercase.title')}</AlertTitle>
            <AlertDescription className="flex flex-col gap-2 text-yellow-600 dark:text-yellow-100">
              <p className="text-xs whitespace-pre-wrap">{t('warning.uppercase.description')}</p>
              <div className="flex flex-row justify-start gap-4">
                <Button
                  variant="warning"
                  size="sm"
                  className="w-auto me-auto text-sm"
                  type="button"
                  onClick={autoFixUppercase}
                >
                  {t('warning.uppercase.autoFix')}
                </Button>
                <div className="flex-1 flex items-center gap-2">
                  <Checkbox
                    id={checkboxId}
                    checked={ignoreWarning}
                    onCheckedChange={setIgnoreWarning}
                    className="rounded border-yellow-600 data-[state=checked]:bg-yellow-600 data-[state=checked]:text-primary-foreground"
                  />
                  <Label htmlFor={checkboxId} className="pb-1">
                    {t('warning.uppercase.ignore')}
                  </Label>
                </div>
              </div>
            </AlertDescription>
          </Alert>
        </div>
      )}
      <div className="flex flex-row align-start space-x-2">
        <Button
          className="flex-0"
          type="submit"
          disabled={isLoading || (hasUppercaseWarning && !ignoreWarning)}
        >
          {isLoading && <ArrowPathIcon className="size-4 ms-2 animate-spin"></ArrowPathIcon>}
          {t('button.' + (edit ? 'update' : 'add'))}
        </Button>
        {additionalSubmitButtons}
        <Button className="flex-0" type="button" variant="secondary" asChild>
          <Link to={'/app/songs'}>{t('button.cancel')}</Link>
        </Button>
      </div>
    </>
  );
}
