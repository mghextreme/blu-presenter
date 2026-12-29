import PlusIcon from '@heroicons/react/24/solid/PlusIcon';
import { ToolbarLinkButton } from '@/components/app/toolbar-link-button';
import { Link, useLoaderData } from 'react-router';
import { useMutation } from '@tanstack/react-query';
import PencilIcon from '@heroicons/react/24/solid/PencilIcon';
import TrashIcon from '@heroicons/react/24/solid/TrashIcon';
import { filterOrganizationsByFeature, isRoleHigherOrEqualThan, ITheme } from '@/types';
import { useServices } from '@/hooks/useServices';
import { useAuth } from '@/hooks/useAuth';
import { useFilteredList } from '@/hooks/use-filtered-list';
import { filterToSelection } from '@/hooks/use-organization-filter';
import { OrganizationBar } from '@/components/app/organization-bar';
import { PageContent } from '@/components/shared/page-content';
import { ListItemCard } from '@/components/shared/list-item-card';
import { QuerySearchForm } from '@/components/shared/query-search-form';
import { LoadMoreButton } from '@/components/shared/load-more';
import { FiltersActiveNotice } from '@/components/shared/filters-active-notice';
import { EmptyList } from '@/components/shared/empty-list';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { SendThemeToOrganization } from '@/components/app/themes/send-theme-to-organization';

export function Themes() {
  const { t } = useTranslation('themes');
  const { organizations } = useAuth();

  const data = useLoaderData() as ITheme[];
  const { themesService } = useServices();

  const availableOrganizations = filterOrganizationsByFeature(organizations, 'themes');

  const list = useFilteredList<ITheme>({
    queryKey: ['themes'],
    defaultValue: data,
    initialOrganizations: filterToSelection(availableOrganizations),
    search: (payload) => themesService.search(payload),
    onError: (e) => {
      toast.error(t('error.search'), {
        description: e?.message || '',
      });
    },
  });

  const filtersActive =
    list.selectedOrganizations.length > 0 &&
    list.selectedOrganizations.length < availableOrganizations.length;

  const deleteTheme = useMutation({
    mutationFn: ({ themeId, organizationId }: { themeId: number; organizationId: number }) =>
      themesService.delete(themeId, organizationId),
    onError: () => toast.error(t('error.deleteTheme')),
  });

  const onDeleteTheme = (theme: ITheme) => {
    if (!theme.organization?.id) {
      return;
    }
    deleteTheme.mutate({ themeId: theme.id, organizationId: theme.organization.id });
  };

  const getCardActions = (theme: ITheme) => {
    const canEdit = isRoleHigherOrEqualThan(theme.organization?.role, 'member');
    const canDelete = isRoleHigherOrEqualThan(theme.organization?.role, 'admin');

    return (
      <>
        <Button
          type="button"
          size="sm"
          title={t('actions.edit')}
          asChild={canEdit}
          disabled={!canEdit}
        >
          {canEdit ? (
            <Link to={`/app/themes/${theme.id}/edit`}>
              <PencilIcon className="size-3" />
            </Link>
          ) : (
            <PencilIcon className="size-3" />
          )}
        </Button>
        <SendThemeToOrganization
          themeId={theme.id}
          name={theme.name}
          sourceOrgId={theme.organization?.id}
        />
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              size="sm"
              className="flex-0"
              variant="destructive"
              disabled={!canDelete}
              title={t('actions.delete')}
            >
              <TrashIcon className="size-3" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t('message.deleteTheme.title')}</AlertDialogTitle>
              <AlertDialogDescription>
                {t('message.deleteTheme.description', { name: theme.name })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('button.cancel')}</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={() => onDeleteTheme(theme)}>
                {t('button.confirm')}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    );
  };

  return (
    <>
      <title>{t('title.list') + ' - BluPresenter'}</title>
      <OrganizationBar
        organizations={availableOrganizations}
        selected={list.selectedOrganizations}
        multiselect
        onOrganizationsChange={list.setOrganizations}
      >
        <ToolbarLinkButton to="/app/themes/add" label={t('actions.create')} Icon={PlusIcon} />
      </OrganizationBar>
      <PageContent className="flex flex-col gap-4">
        <QuerySearchForm
          onSearch={list.setQuery}
          isLoading={list.isLoading}
          placeholder={t('list.search.placeholder')}
        />
        {filtersActive && <FiltersActiveNotice onReset={list.resetOrganizations} />}
        <ul className="space-y-2">
          {list.results.map((theme) => (
            <li key={theme.id}>
              <ListItemCard
                title={theme.name}
                description={t(`theme.${theme.extends}`)}
                organization={theme.organization}
                actions={getCardActions(theme)}
              />
            </li>
          ))}
          {list.hasMore && (
            <li>
              <LoadMoreButton onClick={list.loadMore} isLoading={list.isLoading} />
            </li>
          )}
        </ul>
        {!list.isLoading && list.results.length === 0 && <EmptyList className="mt-2" />}
      </PageContent>
    </>
  );
}
