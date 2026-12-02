import { useTranslation } from 'react-i18next';
import { SendToOrganizationDialog } from '@/components/shared/send-to-organization-dialog';
import { useServices } from '@/hooks/useServices';
import { useSendToOrganizationTargets } from '@/hooks/use-send-to-organization-targets';
import { isRoleHigherOrEqualThan } from '@/types';

interface SendSongToOrganizationProps {
  songId: number;
  title: string;
  artist?: string;
  sourceOrgId?: number;
}

export function SendSongToOrganization({
  songId,
  title,
  artist,
  sourceOrgId,
}: Readonly<SendSongToOrganizationProps>) {
  const { t } = useTranslation('songs');
  const { songsService } = useServices();
  const { targetOrganizations, sourceRole } = useSendToOrganizationTargets(sourceOrgId);

  return (
    <SendToOrganizationDialog
      itemName={artist ? t('message.titleByArtist', { title, artist }) : title}
      sourceOrgId={sourceOrgId}
      targetOrganizations={targetOrganizations}
      canMove={isRoleHigherOrEqualThan(sourceRole, 'admin')}
      onCopy={(targetOrgId, fromOrgId) =>
        songsService.copyToOrganization(songId, targetOrgId, fromOrgId)
      }
      onMove={(targetOrgId, fromOrgId) =>
        songsService.moveToOrganization(songId, targetOrgId, fromOrgId)
      }
    />
  );
}
