import { useTranslation } from 'react-i18next';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { BluPresenterLogo } from '@/components/shared/logo';
import { ControllerModeToggler } from '@/components/app/controller-mode-toggler';
import { Clock } from './clock';
import { BroadcastBadge } from './broadcast-badge';
import { ShortcutsDialogButton } from './shortcuts-dialog';
import { WindowControls } from './window-controls';
import { OpenWindowButton } from './open-window-button';

export function ControllerHeader() {
  const { t } = useTranslation('app');

  return (
    <header className="@container flex h-14 shrink-0 items-center gap-2 border-b bg-background px-2">
      <SidebarTrigger className="size-9" aria-label={t('menu.toggle')} title={t('menu.toggle')} />
      <BluPresenterLogo linkTo="/app" linkClassName="max-sm:hidden" className="h-6" />
      <div className="ml-auto flex items-center gap-2">
        <Button variant="outline" disabled className="hidden lg:flex">
          <Clock />
        </Button>
        {/* Keyboard shortcuts are no use on a phone. */}
        <div className="hidden md:contents">
          <ShortcutsDialogButton />
        </div>
        <ControllerModeToggler />
        <BroadcastBadge />
        <OpenWindowButton />
        <WindowControls />
      </div>
    </header>
  );
}
