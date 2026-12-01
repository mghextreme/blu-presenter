import { describe, it, expect, vi } from 'vite-plus/test';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ControllerProvider } from '@/hooks/controller.provider';
import { useController } from '@/hooks/useController';
import { ISlide, ISlideTextContent } from '@/types';
import { SlideSelector } from '../slide-selector';

vi.mock('react-hotkeys-hook', () => ({
  useHotkeys: vi.fn(),
}));

const slide: ISlide = {
  content: [
    { type: 'lyrics', text: 'First part' } as ISlideTextContent,
    { type: 'lyrics', text: 'Second part' } as ISlideTextContent,
  ],
  comments: [
    { text: 'Soft start', beforeContent: 0 },
    { text: 'Repeat x2', beforeContent: 2 },
  ],
};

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
      <SlideSelector slide={slide} index={1} />
    </ControllerProvider>,
  );
}

describe('SlideSelector', () => {
  it('hides song comments by default', () => {
    renderSlide();

    expect(screen.getByText('First part')).toBeInTheDocument();
    expect(screen.queryByText('Soft start')).not.toBeInTheDocument();
    expect(screen.queryByText('Repeat x2')).not.toBeInTheDocument();
  });

  it('shows song comments in place when enabled', async () => {
    renderSlide();

    await userEvent.click(screen.getByText('Show comments'));

    const texts = ['Soft start', 'First part', 'Second part', 'Repeat x2'].map((text) =>
      screen.getByText(text),
    );
    for (let i = 1; i < texts.length; i++) {
      expect(texts[i - 1].compareDocumentPosition(texts[i])).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    }
  });
});
