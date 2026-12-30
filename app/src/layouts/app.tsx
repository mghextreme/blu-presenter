import { Outlet } from 'react-router';

import { ProtectedRoute } from '@/components/protected-route';
import { AppSidebar } from '@/components/app/sidebar/app-sidebar';
import { AppHeader } from '@/components/app/app-header';
import { OfflineSyncManager } from '@/components/shared/offline-sync-manager';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { Toaster } from '@/components/ui/sonner';
import { useServices } from '@/hooks/useServices';
import { AppHeaderSlotProvider } from '@/hooks/app-header-slot.provider';
import { isSidebarOpenByDefault } from '@/lib/sidebar-state';
import { useEffect } from 'react';

export function AppLayout() {
  const { authService } = useServices();

  useEffect(() => {
    // Failure (e.g. offline) is fine: organizations come from the persisted
    // auth store and are re-synced whenever the app is online.
    authService.refreshOrganizations().catch(() => {
      /* keep cached orgs */
    });
  }, [authService]);

  return (
    <ProtectedRoute>
      <OfflineSyncManager />
      <SidebarProvider defaultOpen={isSidebarOpenByDefault()}>
        <AppSidebar />
        <SidebarInset className="min-w-0">
          <AppHeaderSlotProvider>
            <AppHeader />
            <div className="flex-1 overflow-x-hidden">
              <Outlet />
            </div>
          </AppHeaderSlotProvider>
        </SidebarInset>
      </SidebarProvider>
      <Toaster />
    </ProtectedRoute>
  );
}
