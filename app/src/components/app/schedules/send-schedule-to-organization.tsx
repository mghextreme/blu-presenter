import { useQuery } from '@tanstack/react-query';
import { SendToOrganizationDialog } from '@/components/shared/send-to-organization-dialog';
import { useServices } from '@/hooks/useServices';
import { useSendToOrganizationTargets } from '@/hooks/use-send-to-organization-targets';
import { isRoleHigherOrEqualThan, ISchedule } from '@/types';

interface SendScheduleToOrganizationProps {
  schedule: ISchedule;
}

export function SendScheduleToOrganization({
  schedule,
}: Readonly<SendScheduleToOrganizationProps>) {
  const { schedulesService, usersService } = useServices();
  const { data: profile } = useQuery(usersService.getProfileQuery());
  const sourceOrgId = schedule.organization?.id;
  const { targetOrganizations, sourceRole } = useSendToOrganizationTargets(
    sourceOrgId,
    'schedules',
  );

  const isCreator = profile?.id !== undefined && profile.id === schedule.createdBy;
  const canMove =
    isRoleHigherOrEqualThan(sourceRole, 'admin') ||
    (isRoleHigherOrEqualThan(sourceRole, 'member') && isCreator);

  return (
    <SendToOrganizationDialog
      itemName={schedule.title}
      sourceOrgId={sourceOrgId}
      targetOrganizations={targetOrganizations}
      canMove={canMove}
      onCopy={(targetOrgId, fromOrgId) =>
        schedulesService.copyToOrganization(schedule.id, targetOrgId, fromOrgId)
      }
      onMove={(targetOrgId, fromOrgId) =>
        schedulesService.moveToOrganization(schedule.id, targetOrgId, fromOrgId)
      }
    />
  );
}
