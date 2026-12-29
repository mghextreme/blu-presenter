import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import ChevronUpDownIcon from '@heroicons/react/24/outline/ChevronUpDownIcon';
import UserCircleIcon from '@heroicons/react/24/outline/UserCircleIcon';
import LanguageIcon from '@heroicons/react/24/outline/LanguageIcon';
import SunIcon from '@heroicons/react/24/outline/SunIcon';
import MoonIcon from '@heroicons/react/24/outline/MoonIcon';
import ComputerDesktopIcon from '@heroicons/react/24/outline/ComputerDesktopIcon';
import ArrowRightStartOnRectangleIcon from '@heroicons/react/24/outline/ArrowRightStartOnRectangleIcon';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import { languageOptions } from '@/components/shared/languages';
import { useAuth } from '@/hooks/useAuth';
import { useServices } from '@/hooks/useServices';
import { useSignOut } from '@/hooks/use-sign-out';
import { useTheme } from '@/hooks/useTheme';

const themeOptions = [
  { value: 'light', Icon: SunIcon },
  { value: 'dark', Icon: MoonIcon },
  { value: 'system', Icon: ComputerDesktopIcon },
] as const;

type ThemeOption = (typeof themeOptions)[number]['value'];

function UserIdentity({ name, email }: Readonly<{ name: string; email?: string }>) {
  return (
    <>
      <span
        aria-hidden
        className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sm font-semibold uppercase text-sidebar-primary-foreground"
      >
        {name.charAt(0)}
      </span>
      <span className="grid flex-1 text-left text-sm leading-tight">
        <span className="truncate font-medium">{name}</span>
        {email && email !== name && (
          <span className="truncate text-xs text-muted-foreground">{email}</span>
        )}
      </span>
    </>
  );
}

function LanguageSubmenu() {
  const { t, i18n } = useTranslation('navbar');

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger className="cursor-pointer gap-2">
        <LanguageIcon className="size-4" />
        {t('language.title')}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent>
        <DropdownMenuRadioGroup
          value={i18n.resolvedLanguage}
          onValueChange={(lang) => void i18n.changeLanguage(lang)}
        >
          {languageOptions.map(({ value, label, Flag }) => (
            <DropdownMenuRadioItem key={value} value={value} className="cursor-pointer gap-2">
              <Flag className="size-3" />
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

function ThemeSubmenu() {
  const { t } = useTranslation('navbar');
  const { theme, setTheme } = useTheme();
  const CurrentIcon = themeOptions.find((option) => option.value === theme)?.Icon ?? SunIcon;

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger className="cursor-pointer gap-2">
        <CurrentIcon className="size-4" />
        {t('theme.title')}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent>
        <DropdownMenuRadioGroup
          value={theme}
          onValueChange={(value) => setTheme(value as ThemeOption)}
        >
          {themeOptions.map(({ value, Icon }) => (
            <DropdownMenuRadioItem key={value} value={value} className="cursor-pointer gap-2">
              <Icon className="size-4" />
              {t(`theme.${value}`)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

export function SidebarUserMenu() {
  const { t } = useTranslation('navbar');
  const { isMobile, setOpenMobile } = useSidebar();
  const { user } = useAuth();
  const { usersService } = useServices();
  const { data: profile } = useQuery(usersService.getProfileQuery());
  const signOut = useSignOut();

  const email = user?.email;
  const name = profile?.nickname || email || '';

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="cursor-pointer data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <UserIdentity name={name} email={email} />
              <ChevronUpDownIcon className="ml-auto" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="min-w-56"
            side={isMobile ? 'top' : 'right'}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="flex items-center gap-2 font-normal">
              <UserIdentity name={name} email={email} />
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="cursor-pointer gap-2">
              <Link to="/app/profile" onClick={() => setOpenMobile(false)}>
                <UserCircleIcon className="size-4" />
                {t('profile.profilePage')}
              </Link>
            </DropdownMenuItem>
            <LanguageSubmenu />
            <ThemeSubmenu />
            <DropdownMenuSeparator />
            <DropdownMenuItem className="cursor-pointer gap-2" onSelect={() => void signOut()}>
              <ArrowRightStartOnRectangleIcon className="size-4" />
              {t('profile.signOut')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
