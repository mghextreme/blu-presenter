import { useTranslation } from 'react-i18next';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { BluPresenterLogo } from '@/components/shared/logo';
import { useAppHeaderSlot } from '@/hooks/useAppHeaderSlot';

export function AppHeader() {
  const { t } = useTranslation('app');
  const slot = useAppHeaderSlot();

  return (
    <header className="group/header @container sticky top-0 z-30 h-14 shrink-0 border-b bg-background [--page-leading:3.5rem]">
      <div className="absolute inset-y-0 left-2 z-10 flex items-center gap-2">
        <SidebarTrigger className="size-9" aria-label={t('menu.toggle')} title={t('menu.toggle')} />
        <BluPresenterLogo
          linkTo="/app"
          linkClassName="md:hidden group-has-[[data-header-slot]:not(:empty)]/header:hidden"
          className="h-6"
        />
      </div>
      <div ref={slot?.setTarget} data-header-slot className="h-full empty:hidden" />
    </header>
  );
}
