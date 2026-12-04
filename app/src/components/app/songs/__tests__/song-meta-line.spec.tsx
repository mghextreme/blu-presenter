import { describe, it, expect, vi } from 'vite-plus/test';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { render } from '@/test/test-utils';
import { SongMetaLine } from '../song-meta-line';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

describe('SongMetaLine', () => {
  const user = userEvent.setup({ pointerEventsCheck: 0 });

  it('runs the metronome at the song tempo until stopped', async () => {
    render(<SongMetaLine song={{ bpm: 120, musicalKey: 'G' }} />);

    expect(screen.queryByTestId('metronome')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'meta.metronomeStart' }));
    expect(screen.getByTestId('metronome').style.getPropertyValue('--beat-duration')).toBe('0.5s');

    await user.click(screen.getByRole('button', { name: 'meta.metronomeStop' }));
    expect(screen.queryByTestId('metronome')).not.toBeInTheDocument();
  });

  it('offers no metronome without a BPM', () => {
    render(<SongMetaLine song={{ bpm: null, musicalKey: 'G' }} />);

    expect(screen.getByText('meta.key')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders nothing without a key or BPM', () => {
    const { container } = render(<SongMetaLine song={{ bpm: null, musicalKey: null }} />);

    expect(container).toBeEmptyDOMElement();
  });
});
