import { useRef, useState } from 'react';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import i18next from 'i18next';
import { useTranslation } from 'react-i18next';
import { SupportedLanguage, isRoleHigherOrEqualThan } from '@/types';
import { SongSchema } from '@/types/schemas/song.schema';
import { ImportSongSchema } from '@/types/schemas/import-song.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '@/hooks/useAuth';
import { useServices } from '@/hooks/useServices';
import { ControllerProvider } from '@/hooks/controller.provider';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { EditSongForm, EditSongFormHandle } from '@/components/app/songs/edit-form';
import { SongPreview } from '@/components/app/songs/song-preview';
import { OrganizationBar, OptionalOrganization } from '@/components/app/organization-bar';
import { PageContent } from '@/components/shared/page-content';
import { PreviewIcon } from '@/components/icons/preview';
import { parseSongText } from '@/lib/songs';
import { toast } from 'sonner';

export function ImportSong() {
  const { t } = useTranslation('songs');
  const { organization, organizations } = useAuth();
  const curLang = (i18next.resolvedLanguage || 'en') as SupportedLanguage;

  const organizationsToAddTo = organizations.filter((org) =>
    isRoleHigherOrEqualThan(org.role, 'member'),
  );

  const [selectedOrganizations, setSelectedOrganizations] = useState<OptionalOrganization[]>(() => {
    const initial =
      organizationsToAddTo.find((org) => org.id === organization?.id) ?? organizationsToAddTo[0];
    return initial ? [initial] : [];
  });

  const [step, setStep] = useState<number>(1);
  const pageWidth = step === 1 ? 'narrow' : 'wide';

  const navigate = useNavigate();
  const { songsService } = useServices();

  const importSongText = useMutation({
    mutationFn: ({ text, orgId }: { text: string; orgId: number }) =>
      songsService.importText(text, orgId),
  });

  const form = useForm<z.infer<typeof ImportSongSchema>>({
    resolver: zodResolver(ImportSongSchema),
    defaultValues: {
      fullText: '',
      blocks: [],
    },
  });

  const onSubmitStep1 = async (data: z.infer<typeof ImportSongSchema>) => {
    const text = data.fullText.trim();
    const orgId = selectedOrganizations[0]?.id;

    if (text.startsWith('---') && !!orgId) {
      const song = await importSongText.mutateAsync({ text, orgId }).catch(() => null);

      if (song) {
        toast.success(t('message.import.successTitle'), {
          description: t('message.import.successDescription'),
        });
        void navigate(`/app/songs/${song.id}/edit`);
        return;
      }

      toast.warning(t('message.import.fallbackTitle'), {
        description: t('message.import.fallbackDescription'),
      });
    }

    const parsed = parseSongText(data.fullText);
    setInitialFormValues({
      id: 0,
      title: parsed.title,
      artist: parsed.artist,
      language: curLang,
      blocks: parsed.blocks,
      references: [],
      bpm: null,
      musicalKey: '',
      tags: [],
      notes: '',
    });
    setStep(2);
  };

  const [initialFormValues, setInitialFormValues] = useState<z.infer<typeof SongSchema> | null>(
    null,
  );

  const editFormRef = useRef<EditSongFormHandle>(null);

  return (
    <>
      <title>{t('title.import') + ' - BluPresenter'}</title>
      <OrganizationBar
        width={pageWidth}
        organizations={organizationsToAddTo}
        selected={selectedOrganizations}
        editable
        subtitle={t('add.to')}
        onOrganizationsChange={setSelectedOrganizations}
      >
        {step === 2 && (
          <ControllerProvider>
            <SongPreview getSong={() => editFormRef.current?.getFormValues()}>
              <Button type="button" size="sm" title={t('actions.preview')}>
                <PreviewIcon className="size-5" />
              </Button>
            </SongPreview>
          </ControllerProvider>
        )}
      </OrganizationBar>
      <PageContent width={pageWidth}>
        {step === 1 && (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmitStep1)} className="flex flex-col space-y-3">
              <div className="space-y-3">
                <FormField
                  control={form.control}
                  name="fullText"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('input.import.label')}</FormLabel>
                      <FormDescription>{t('input.import.description')}</FormDescription>
                      <FormControl>
                        <Textarea {...field} className="min-h-[300px]" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                ></FormField>

                <div className="flex flex-row align-start space-x-2">
                  <Button className="flex-0" type="submit" disabled={importSongText.isPending}>
                    {t('button.continue')}
                  </Button>
                  <Button className="flex-0" type="button" variant="secondary" asChild>
                    <Link to={'/app/songs'}>{t('button.cancel')}</Link>
                  </Button>
                </div>
              </div>
            </form>
          </Form>
        )}
        {step === 2 && (
          <EditSongForm
            edit={false}
            formValues={initialFormValues ?? undefined}
            organizationId={selectedOrganizations[0]?.id}
            ref={editFormRef}
            additionalSubmitButtons={
              <Button
                className="flex-0"
                type="button"
                variant="secondary"
                onClick={() => setStep(1)}
              >
                {t('button.back')}
              </Button>
            }
          />
        )}
      </PageContent>
    </>
  );
}
