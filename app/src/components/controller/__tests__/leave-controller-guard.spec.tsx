import { describe, it, expect, vi } from 'vite-plus/test';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, Link, RouterProvider } from 'react-router';

import { ControllerProvider } from '@/hooks/controller.provider';
import { useController } from '@/hooks/useController';
import { IWindow } from '@/types';
import { LeaveControllerGuard } from '../leave-controller-guard';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

vi.mock('react-hotkeys-hook', () => ({
  useHotkeys: vi.fn(),
}));

vi.mock('@/hooks/window.provider', () => ({
  WindowProvider: () => null,
}));

function OpenWindowButton() {
  const { addWindow } = useController((s) => ({ addWindow: s.addWindow }));
  return <button onClick={() => addWindow({ id: 'window-1' } as IWindow)}>Open window</button>;
}

function renderController() {
  const router = createMemoryRouter(
    [
      {
        path: '/app/controller',
        element: (
          <ControllerProvider>
            <OpenWindowButton />
            <Link to="/app">Go home</Link>
            <LeaveControllerGuard />
          </ControllerProvider>
        ),
      },
      { path: '/app', element: <p>Home page</p> },
    ],
    { initialEntries: ['/app/controller'] },
  );
  render(<RouterProvider router={router} />);
}

function dispatchBeforeUnload() {
  const event = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);
  return event;
}

describe('LeaveControllerGuard', () => {
  const user = userEvent.setup({ pointerEventsCheck: 0 });

  it('navigates away without asking when no window is open', async () => {
    renderController();

    await user.click(screen.getByText('Go home'));

    expect(await screen.findByText('Home page')).toBeInTheDocument();
    expect(screen.queryByText('leave.title')).not.toBeInTheDocument();
  });

  it('asks before navigating away while a window is open', async () => {
    renderController();
    await user.click(screen.getByText('Open window'));

    await user.click(screen.getByText('Go home'));

    expect(await screen.findByText('leave.title')).toBeInTheDocument();
    expect(screen.queryByText('Home page')).not.toBeInTheDocument();
  });

  it('stays on the controller when the user chooses to stay', async () => {
    renderController();
    await user.click(screen.getByText('Open window'));
    await user.click(screen.getByText('Go home'));

    await user.click(await screen.findByText('leave.stay'));

    expect(screen.queryByText('leave.title')).not.toBeInTheDocument();
    expect(screen.getByText('Open window')).toBeInTheDocument();
    expect(screen.queryByText('Home page')).not.toBeInTheDocument();
  });

  it('leaves the controller when the user confirms', async () => {
    renderController();
    await user.click(screen.getByText('Open window'));
    await user.click(screen.getByText('Go home'));

    await user.click(await screen.findByText('leave.leave'));

    expect(await screen.findByText('Home page')).toBeInTheDocument();
  });

  it('asks the browser to confirm unloading only while a window is open', async () => {
    renderController();
    expect(dispatchBeforeUnload().defaultPrevented).toBe(false);

    await user.click(screen.getByText('Open window'));

    expect(dispatchBeforeUnload().defaultPrevented).toBe(true);
  });
});
