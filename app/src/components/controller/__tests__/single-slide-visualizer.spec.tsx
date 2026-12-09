import { describe, it, expect, vi, beforeEach } from 'vite-plus/test';
import { act, render } from '@testing-library/react';
import { ControllerProvider } from '@/hooks/controller.provider';
import { useController } from '@/hooks/useController';
import { ControllerState } from '@/hooks/controller.store';
import { useLocalMedia } from '@/lib/local-media/local-media.store';
import { toScheduleMedia } from '@/lib/local-media/to-schedule-media';
import { ITheme, LyricsTheme } from '@/types';
import { SingleSlideVisualizer } from '../single-slide-visualizer';

vi.mock('@/lib/local-media/db', () => ({
  localMediaDb: { files: { get: async () => undefined, put: async () => undefined } },
}));

vi.mock('react-hotkeys-hook', () => ({
  useHotkeys: vi.fn(),
}));

const themeWithMedia = (enabled: boolean): ITheme => ({
  ...LyricsTheme,
  config: { ...LyricsTheme.config!, media: { enabled, backgroundColor: '#112233' } },
});

const imageItem = toScheduleMedia({ mediaKey: 'k', fileName: 'logo.png', mimeType: 'image/png' });

function renderImageSlide(theme: ITheme) {
  let controller: ControllerState | undefined;
  const Capture = () => {
    controller = useController((s) => s);
    return null;
  };

  const view = render(
    <ControllerProvider>
      <Capture />
      <SingleSlideVisualizer theme={theme} />
    </ControllerProvider>,
  );
  act(() => controller!.setScheduleItem(imageItem));
  return view;
}

describe('SingleSlideVisualizer with media', () => {
  beforeEach(() => {
    useLocalMedia.setState({ entries: { k: { status: 'ready', url: 'blob:test/1' } } });
  });

  it('shows the image on the theme media background', () => {
    const { container } = renderImageSlide(themeWithMedia(true));

    expect(container.querySelector('img')?.getAttribute('src')).toBe('blob:test/1');
    expect((container.firstElementChild as HTMLElement).style.backgroundColor).toBe(
      'rgb(17, 34, 51)',
    );
  });

  it('hides the image when the theme does not show media', () => {
    const { container } = renderImageSlide(themeWithMedia(false));

    expect(container.querySelector('img')).toBeNull();
  });
});
