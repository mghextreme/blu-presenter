import { SendToOrganizationDialog } from '@/components/shared/send-to-organization-dialog';
import { useServices } from '@/hooks/useServices';
import { useSendToOrganizationTargets } from '@/hooks/use-send-to-organization-targets';
import { isRoleHigherOrEqualThan } from '@/types';

interface SendThemeToOrganizationProps {
  themeId: number;
  name: string;
  sourceOrgId?: number;
}

export function SendThemeToOrganization({
  themeId,
  name,
  sourceOrgId,
}: Readonly<SendThemeToOrganizationProps>) {
  const { themesService } = useServices();
  const { targetOrganizations, sourceRole } = useSendToOrganizationTargets(sourceOrgId, 'themes');

  return (
    <SendToOrganizationDialog
      itemName={name}
      sourceOrgId={sourceOrgId}
      targetOrganizations={targetOrganizations}
      canMove={isRoleHigherOrEqualThan(sourceRole, 'admin')}
      onCopy={(targetOrgId, fromOrgId) =>
        themesService.copyToOrganization(themeId, targetOrgId, fromOrgId)
      }
      onMove={(targetOrgId, fromOrgId) =>
        themesService.moveToOrganization(themeId, targetOrgId, fromOrgId)
      }
    />
  );
}
