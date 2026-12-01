import { describe, it, expect, vi } from 'vite-plus/test';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ControllerProvider } from '@/hooks/controller.provider';
import { useController } from '@/hooks/useController';
import { ISong } from '@/types';
import { songLayout, songSlides } from '@/lib/song-layout';
import { SlideSelector } from '../slide-selector';

vi.mock('react-hotkeys-hook', () => ({
  useHotkeys: vi.fn(),
}));

const song = {
  title: 'Song',
  blocks: [
    {
      lines: [
        { type: 'comments', content: 'Soft start' },
        { type: 'lyrics', content: 'First line' },
        { type: 'lyrics', content: 'Second line' },
        { type: 'lyrics', content: 'Third line' },
        { type: 'comments', content: 'Repeat x2' },
      ],
    },
  ],
} as ISong;
const layout = songLayout(song);
const slide = songSlides(layout)[1];

function ShowCommentsButton() {
  const { config, setConfig } = useController((s) => ({
    config: s.config,
    setConfig: s.setConfig,
  }));
  return (
    <button onClick={() => setConfig({ ...config, showComments: true })}>Show comments</button>
  );
}

function renderSlide() {
  render(
    <ControllerProvider>
      <ShowCommentsButton />
      <SlideSelector slide={slide} layoutBlock={layout[0]} index={1} />
    </ControllerProvider>,
  );
}

describe('SlideSelector', () => {
  it('hides song comments by default', () => {
    renderSlide();

    expect(screen.getByText(/First line/)).toBeInTheDocument();
    expect(screen.queryByText('Soft start')).not.toBeInTheDocument();
    expect(screen.queryByText('Repeat x2')).not.toBeInTheDocument();
  });

  it('shows song comments in place when enabled', async () => {
    renderSlide();

    await userEvent.click(screen.getByText('Show comments'));

    const texts = ['Song', 'Soft start', /First line/, 'Third line', 'Repeat x2'].map((text) =>
      screen.getByText(text),
    );
    for (let i = 1; i < texts.length; i++) {
      expect(texts[i - 1].compareDocumentPosition(texts[i])).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    }
  });
});
