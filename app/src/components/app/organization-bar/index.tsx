import { ReactNode } from 'react';
import { IOrganization } from '@/types';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { pageColumn, type PageWidth } from '@/lib/page-column';
import { AppHeaderPortal } from '@/components/app/app-header-portal';
import { OrganizationBarSelector } from './single-select';
import { OrganizationBarFilter } from './multi-select';
import { OrganizationBarLabel } from './read-only-label';

export type OptionalOrganization = IOrganization | null;

interface OrganizationBarProps {
  /** Options to pick from. A `null` entry represents the public archive. */
  organizations: OptionalOrganization[];
  /** Controlled selection. Empty or undefined means "all organizations". */
  selected?: OptionalOrganization[];
  subtitle?: string;
  /** Single-select picker for choosing the target organization of new content. */
  editable?: boolean;
  /** Multi-select filter for list pages. */
  multiselect?: boolean;
  onOrganizationsChange?: (orgs: OptionalOrganization[]) => void;
  /** Width of the page below, so the bar lines up with its content. */
  width?: PageWidth;
  children?: ReactNode;
}

export function OrganizationBar({
  organizations,
  selected,
  subtitle,
  editable = false,
  multiselect = false,
  onOrganizationsChange,
  width = 'wide',
  children,
}: Readonly<OrganizationBarProps>) {
  const handleChange = (orgs: OptionalOrganization[]) => {
    if (editable && orgs[0]) {
      const org = useAuth.getState().organizations.find((o) => o.id === orgs[0]?.id);
      if (org) {
        useAuth.getState().setOrganizationById(org.id);
      }
    }
    onOrganizationsChange?.(orgs);
  };

  const content = (
    <>
      <div className="flex min-w-0 items-center gap-2">
        {editable ? (
          <OrganizationBarSelector
            organizations={organizations}
            selected={selected?.[0]}
            onSelectedChange={(org) => handleChange([org])}
            subtitle={subtitle}
          />
        ) : multiselect ? (
          <OrganizationBarFilter
            organizations={organizations}
            selected={selected}
            onOrganizationsChange={handleChange}
          />
        ) : (
          <OrganizationBarLabel organizations={organizations} subtitle={subtitle} />
        )}
      </div>
      {children && <div className="ml-auto flex shrink-0 items-center gap-2">{children}</div>}
    </>
  );

  return (
    <AppHeaderPortal
      fallback={
        <div className="border-b bg-card py-3">
          <div className={cn(pageColumn(width), 'flex flex-wrap items-center gap-2')}>
            {content}
          </div>
        </div>
      }
    >
      <div className={cn(pageColumn(width), 'flex h-full items-center gap-2')}>{content}</div>
    </AppHeaderPortal>
  );
}
