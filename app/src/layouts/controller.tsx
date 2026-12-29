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
          {/* The controller needs the room: the navigation starts hidden, and opening it
              here doesn't change how it starts on the other pages. */}
          <SidebarProvider defaultOpen={false} persistOpenState={false} className="h-svh">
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
