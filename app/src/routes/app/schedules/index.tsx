import PlusIcon from '@heroicons/react/24/solid/PlusIcon';
import { ToolbarLinkButton } from '@/components/app/toolbar-link-button';
import { Link, useLoaderData } from 'react-router';
import { useMutation } from '@tanstack/react-query';
import { format, parse } from 'date-fns';
import EyeIcon from '@heroicons/react/24/solid/EyeIcon';
import PencilIcon from '@heroicons/react/24/solid/PencilIcon';
import TrashIcon from '@heroicons/react/24/solid/TrashIcon';
import { ISchedule, filterOrganizationsByFeature, isRoleHigherOrEqualThan } from '@/types';
import { getLocaleConfig } from '@/components/ui/date-picker';
import { useServices } from '@/hooks/useServices';
import { useAuth } from '@/hooks/useAuth';
import { useFilteredList } from '@/hooks/use-filtered-list';
import { filterToSelection } from '@/hooks/use-organization-filter';
import { OrganizationBar } from '@/components/app/organization-bar';
import { PageContent } from '@/components/shared/page-content';
import { ListItemCard } from '@/components/shared/list-item-card';
import { ScheduleOfflineButton } from '@/components/app/offline/schedule-offline-button';
import { SendScheduleToOrganization } from '@/components/app/schedules/send-schedule-to-organization';
import { QuerySearchForm } from '@/components/shared/query-search-form';
import { LoadMoreButton } from '@/components/shared/load-more';
import { FiltersActiveNotice } from '@/components/shared/filters-active-notice';
import { EmptyList } from '@/components/shared/empty-list';
import { DateRangePicker } from '@/components/ui/date-range-picker';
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

export function Schedules() {
  const { t, i18n } = useTranslation('schedules');
  const { organizations } = useAuth();

  const data = useLoaderData() as ISchedule[];
  const { schedulesService } = useServices();

  const availableOrganizations = filterOrganizationsByFeature(organizations, 'schedules');

  const list = useFilteredList<ISchedule>({
    queryKey: ['schedules'],
    defaultValue: data,
    initialOrganizations: filterToSelection(availableOrganizations),
    search: (payload) => schedulesService.search(payload),
    onError: (e) => {
      toast.error(t('error.search'), {
        description: e?.message || '',
      });
    },
  });

  const filtersActive =
    list.selectedOrganizations.length > 0 &&
    list.selectedOrganizations.length < availableOrganizations.length;

  const lang = i18n.language?.substring(0, 2) ?? 'en';
  const { dateFns, formatStr } = getLocaleConfig(lang);

  const formatDate = (date: string | null | undefined) => {
    if (!date) return '';
    try {
      const parsed = parse(date, 'yyyy-MM-dd', new Date());
      return format(parsed, formatStr, { locale: dateFns });
    } catch {
      return date;
    }
  };

  const deleteSchedule = useMutation({
    mutationFn: ({ scheduleId, organizationId }: { scheduleId: number; organizationId: number }) =>
      schedulesService.delete(scheduleId, organizationId),
    onError: () => {
      toast.error(t('error.deleteSchedule'));
    },
  });

  const onDeleteSchedule = (schedule: ISchedule) => {
    if (!schedule.organization?.id) {
      return;
    }

    deleteSchedule.mutate({ scheduleId: schedule.id, organizationId: schedule.organization.id });
  };

  const getCardActions = (schedule: ISchedule) => {
    const canManage = isRoleHigherOrEqualThan(schedule.organization?.role, 'member');

    return (
      <>
        <Button type="button" size="sm" title={t('actions.view')} asChild>
          <Link to={`/app/schedules/${schedule.id}/view`}>
            <EyeIcon className="size-3" />
          </Link>
        </Button>
        <Button
          type="button"
          size="sm"
          title={t('actions.edit')}
          asChild={canManage}
          disabled={!canManage}
        >
          {canManage ? (
            <Link to={`/app/schedules/${schedule.id}/edit`}>
              <PencilIcon className="size-3" />
            </Link>
          ) : (
            <PencilIcon className="size-3" />
          )}
        </Button>
        <SendScheduleToOrganization schedule={schedule} />
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              size="sm"
              className="flex-0"
              variant="destructive"
              disabled={!canManage}
              title={t('actions.delete')}
            >
              <TrashIcon className="size-3" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t('message.deleteSchedule.title')}</AlertDialogTitle>
              <AlertDialogDescription>
                {t('message.deleteSchedule.description', { name: schedule.title })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('button.cancel')}</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={() => onDeleteSchedule(schedule)}>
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
        <ToolbarLinkButton to="/app/schedules/add" label={t('actions.create')} Icon={PlusIcon} />
      </OrganizationBar>
      <PageContent className="flex flex-col gap-4">
        <QuerySearchForm
          onSearch={list.setQuery}
          isLoading={list.isLoading}
          placeholder={t('search.placeholder')}
        >
          <DateRangePicker
            value={list.dateRange}
            onChange={list.setDateRange}
            placeholder={t('search.dateRange.placeholder')}
            clearLabel={t('search.dateRange.clear')}
            numberOfMonths={2}
            className="w-full sm:w-72"
          />
        </QuerySearchForm>
        {filtersActive && <FiltersActiveNotice onReset={list.resetOrganizations} />}
        <ul className="space-y-2">
          {list.results.map((schedule) => (
            <li key={schedule.id}>
              <ListItemCard
                title={schedule.title}
                description={formatDate(schedule.date)}
                organization={schedule.organization}
                actions={
                  <>
                    <ScheduleOfflineButton schedule={schedule} />
                    {getCardActions(schedule)}
                  </>
                }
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
