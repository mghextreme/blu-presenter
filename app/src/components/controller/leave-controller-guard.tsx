import { useCallback } from 'react';
import { BlockerFunction, useBeforeUnload, useBlocker } from 'react-router';
import { useTranslation } from 'react-i18next';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useController } from '@/hooks/useController';

/** Asks for confirmation before leaving the controller, because leaving closes the projector windows. */
export function LeaveControllerGuard() {
  const { t } = useTranslation('controller');
  const { hasOpenWindows } = useController((s) => ({ hasOpenWindows: s.windows.length > 0 }));

  const shouldBlock = useCallback<BlockerFunction>(
    ({ currentLocation, nextLocation }) =>
      hasOpenWindows && currentLocation.pathname !== nextLocation.pathname,
    [hasOpenWindows],
  );
  const blocker = useBlocker(shouldBlock);

  useBeforeUnload(
    useCallback(
      (event) => {
        if (hasOpenWindows) event.preventDefault();
      },
      [hasOpenWindows],
    ),
  );

  return (
    <AlertDialog
      open={blocker.state === 'blocked'}
      onOpenChange={(open) => {
        if (!open) blocker.reset?.();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('leave.title')}</AlertDialogTitle>
          <AlertDialogDescription>{t('leave.description')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('leave.stay')}</AlertDialogCancel>
          <AlertDialogAction onClick={() => blocker.proceed?.()}>
            {t('leave.leave')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
