import { Outlet } from 'react-router';

import { ProtectedRoute } from '@/components/protected-route';
import { AppSidebar } from '@/components/app/sidebar/app-sidebar';
import { ControllerHeader } from '@/components/controller/controller-header';
import { LeaveControllerGuard } from '@/components/controller/leave-controller-guard';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { Toaster } from '@/components/ui/sonner';
import { ControllerProvider } from '@/hooks/controller.provider';
import { BroadcastProvider } from '@/hooks/broadcast.provider';

export function ControllerLayout() {
  return (
    <ProtectedRoute>
      <ControllerProvider storeState={true}>
        <BroadcastProvider>
          {/* Ctrl+B blanks the projector here, and the controller needs the room: the
              navigation starts hidden and keeps its own open state out of the rest of the app. */}
          <SidebarProvider
            defaultOpen={false}
            keyboardShortcut={false}
            persistOpenState={false}
            className="h-svh"
          >
            <AppSidebar collapsible="offcanvas" />
            <SidebarInset className="min-w-0 overflow-hidden">
              <ControllerHeader />
              <Outlet />
            </SidebarInset>
          </SidebarProvider>
          <LeaveControllerGuard />
          <Toaster />
        </BroadcastProvider>
      </ControllerProvider>
    </ProtectedRoute>
  );
}
