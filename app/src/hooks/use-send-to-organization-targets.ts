import { useAuth } from '@/hooks/useAuth';
import {
  filterOrganizationsByFeature,
  isRoleHigherOrEqualThan,
  OrganizationFeature,
} from '@/types';

export function useSendToOrganizationTargets(sourceOrgId?: number, feature?: OrganizationFeature) {
  const { organizations } = useAuth();
  const withFeature = feature
    ? filterOrganizationsByFeature(organizations, feature)
    : organizations;

  return {
    targetOrganizations: withFeature.filter((org) => isRoleHigherOrEqualThan(org.role, 'member')),
    sourceRole: organizations.find((org) => org.id === sourceOrgId)?.role,
  };
}
