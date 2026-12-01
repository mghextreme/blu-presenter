import { Outlet } from 'react-router';

import { ProtectedRoute } from '@/components/protected-route';
import { ControllerNavbar } from '@/components/controller/navbar';
import { LeaveControllerGuard } from '@/components/controller/leave-controller-guard';
import { ControllerProvider } from '@/hooks/controller.provider';
import { BroadcastProvider } from '@/hooks/broadcast.provider';
import { Toaster } from '@/components/ui/sonner';

export function ControllerLayout() {
  return (
    <ProtectedRoute>
      <div className="min-h-screen h-screen bg-card flex flex-col justify-stretch">
        <ControllerProvider storeState={true}>
          <BroadcastProvider>
            <ControllerNavbar />
            <Outlet />
            <LeaveControllerGuard />
            <Toaster />
          </BroadcastProvider>
        </ControllerProvider>
      </div>
    </ProtectedRoute>
  );
}
