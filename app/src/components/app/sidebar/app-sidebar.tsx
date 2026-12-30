import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar';
import { BluPresenterLogo, BluPresenterSlashIcon } from '@/components/shared/logo';
import { SidebarNav } from './sidebar-nav';
import { SidebarUserMenu } from './sidebar-user-menu';

function SidebarBrand() {
  const { setOpenMobile } = useSidebar();
  const closeMobileSidebar = () => setOpenMobile(false);

  return (
    <div className="flex h-10 items-center px-2 group-data-[collapsible=icon]:px-0">
      <BluPresenterLogo
        linkTo="/app"
        onClick={closeMobileSidebar}
        linkClassName="group-data-[collapsible=icon]:hidden"
        className="h-6"
      />
      <Link
        to="/app"
        onClick={closeMobileSidebar}
        aria-label="BluPresenter"
        className="hidden size-8 items-center justify-center group-data-[collapsible=icon]:flex"
      >
        <BluPresenterSlashIcon className="h-6" />
      </Link>
    </div>
  );
}

export function AppSidebar({
  collapsible = 'icon',
}: Readonly<{ collapsible?: ComponentProps<typeof Sidebar>['collapsible'] }>) {
  const { t } = useTranslation('app');

  return (
    <Sidebar
      collapsible={collapsible}
      mobileTitle={t('menu.navigation')}
      mobileDescription={t('menu.navigationDescription')}
    >
      <SidebarHeader>
        <SidebarBrand />
      </SidebarHeader>
      <SidebarContent>
        <SidebarNav />
      </SidebarContent>
      <SidebarFooter>
        <SidebarUserMenu />
      </SidebarFooter>
      <SidebarRail aria-label={t('menu.toggle')} title={t('menu.toggle')} />
    </Sidebar>
  );
}
