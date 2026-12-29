import type { ComponentType, SVGProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useMatch } from 'react-router';
import HomeIcon from '@heroicons/react/24/outline/HomeIcon';
import PresentationChartBarIcon from '@heroicons/react/24/outline/PresentationChartBarIcon';
import MusicalNoteIcon from '@heroicons/react/24/outline/MusicalNoteIcon';
import CalendarDaysIcon from '@heroicons/react/24/outline/CalendarDaysIcon';
import SwatchIcon from '@heroicons/react/24/outline/SwatchIcon';
import SignalIcon from '@heroicons/react/24/outline/SignalIcon';
import BuildingOffice2Icon from '@heroicons/react/24/outline/BuildingOffice2Icon';
import UserCircleIcon from '@heroicons/react/24/outline/UserCircleIcon';
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import { useAuth } from '@/hooks/useAuth';
import { isRoleHigherOrEqualThan } from '@/types';

type NavItem = {
  to: string;
  labelKey: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  exact?: boolean;
  disabled?: boolean;
};

type NavGroup = {
  labelKey: string;
  items: NavItem[];
};

function SidebarNavLink({
  to,
  labelKey,
  Icon,
  exact = false,
  disabled = false,
}: Readonly<NavItem>) {
  const { t } = useTranslation('app');
  const { setOpenMobile } = useSidebar();
  const isActive = useMatch({ path: to, end: exact }) !== null;
  const label = t(labelKey);

  if (disabled) {
    return (
      <SidebarMenuButton disabled tooltip={label}>
        <Icon />
        <span>{label}</span>
      </SidebarMenuButton>
    );
  }

  return (
    <SidebarMenuButton asChild isActive={isActive} tooltip={label}>
      <Link
        to={to}
        aria-current={isActive ? 'page' : undefined}
        onClick={() => setOpenMobile(false)}
      >
        <Icon />
        <span>{label}</span>
      </Link>
    </SidebarMenuButton>
  );
}

function useNavGroups(): NavGroup[] {
  const { organizations } = useAuth();
  const canManageSessions = organizations.some((org) => isRoleHigherOrEqualThan(org.role, 'admin'));

  return [
    {
      labelKey: 'menu.title.menu',
      items: [
        { to: '/app', labelKey: 'menu.home', Icon: HomeIcon, exact: true },
        { to: '/app/controller', labelKey: 'menu.controller', Icon: PresentationChartBarIcon },
      ],
    },
    {
      labelKey: 'menu.title.entries',
      items: [
        { to: '/app/songs', labelKey: 'menu.songs', Icon: MusicalNoteIcon },
        { to: '/app/schedules', labelKey: 'menu.schedules', Icon: CalendarDaysIcon },
        { to: '/app/themes', labelKey: 'menu.themes', Icon: SwatchIcon },
        {
          to: '/app/sessions',
          labelKey: 'menu.sessions',
          Icon: SignalIcon,
          disabled: !canManageSessions,
        },
      ],
    },
    {
      labelKey: 'menu.title.settings',
      items: [
        { to: '/app/organization', labelKey: 'menu.organization', Icon: BuildingOffice2Icon },
        { to: '/app/profile', labelKey: 'menu.profile', Icon: UserCircleIcon },
      ],
    },
  ];
}

export function SidebarNav() {
  const { t } = useTranslation('app');
  const groups = useNavGroups();

  return groups.map((group) => (
    <SidebarGroup key={group.labelKey}>
      <SidebarGroupLabel>{t(group.labelKey)}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {group.items.map((item) => (
            <SidebarMenuItem key={item.to}>
              <SidebarNavLink {...item} />
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  ));
}
