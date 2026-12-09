import { describe, it, expect, vi, beforeEach } from 'vite-plus/test';
import { act, render, waitFor } from '@testing-library/react';
import { ReactNode } from 'react';
import { ControllerProvider } from '@/hooks/controller.provider';
import { useController } from '@/hooks/useController';
import { ControllerState } from '@/hooks/controller.store';
import { WindowProviderContext } from '@/hooks/window.context';
import { useLocalMedia } from '@/lib/local-media/local-media.store';
import { LocalMediaContent } from '../local-media-content';

vi.mock('@/lib/local-media/db', () => ({
  localMediaDb: { files: { get: async () => undefined, put: async () => undefined } },
}));

vi.mock('react-hotkeys-hook', () => ({
  useHotkeys: vi.fn(),
}));

vi.mock('@/hooks/window.provider', () => ({
  WindowProvider: () => null,
}));

const wrapper = ({ children }: { children: ReactNode }) => (
  <ControllerProvider>{children}</ControllerProvider>
);

describe('LocalMediaContent', () => {
  beforeEach(() => {
    useLocalMedia.setState({ entries: {} });
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
  });

  it('shows nothing for a file this device does not have', async () => {
    const { container, findByText } = render(
      <>
        <LocalMediaContent content={{ type: 'media', mediaKey: 'unknown', kind: 'image' }} />
        <span>rendered</span>
      </>,
      { wrapper },
    );

    await findByText('rendered');
    expect(container.querySelector('img, video')).toBeNull();
  });

  it('shows a ready image', () => {
    useLocalMedia.setState({ entries: { k: { status: 'ready', url: 'blob:test/1' } } });

    const { container } = render(
      <LocalMediaContent content={{ type: 'media', mediaKey: 'k', kind: 'image' }} />,
      { wrapper },
    );

    expect(container.querySelector('img')?.getAttribute('src')).toBe('blob:test/1');
  });

  it('shows a ready video muted in the controller preview', () => {
    useLocalMedia.setState({ entries: { k: { status: 'ready', url: 'blob:test/1' } } });

    const { container } = render(
      <LocalMediaContent content={{ type: 'media', mediaKey: 'k', kind: 'video' }} />,
      { wrapper },
    );

    const video = container.querySelector('video');
    expect(video?.getAttribute('src')).toBe('blob:test/1');
    expect(video?.muted).toBe(true);
  });

  it('falls back to playing muted when the projector window refuses sound', async () => {
    useLocalMedia.setState({ entries: { k: { status: 'ready', url: 'blob:test/1' } } });
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (
      this: HTMLMediaElement,
    ) {
      return this.muted
        ? Promise.resolve()
        : Promise.reject(new DOMException('Needs a click', 'NotAllowedError'));
    });

    let controller: ControllerState | undefined;
    const Capture = () => {
      controller = useController((s) => s);
      return null;
    };
    const { container } = render(
      <WindowProviderContext.Provider value={{ windowId: 'w1' }}>
        <Capture />
        <LocalMediaContent content={{ type: 'media', mediaKey: 'k', kind: 'video' }} />
      </WindowProviderContext.Provider>,
      { wrapper },
    );
    act(() => controller!.addWindow({ id: 'w1', name: 'Window' } as never));

    act(() => controller!.toggleMediaPlaying());

    await waitFor(() => expect(controller!.mediaPlayback.muted).toBe(true));
    expect(container.querySelector('video')?.muted).toBe(true);
  });
});
