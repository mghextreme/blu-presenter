import { describe, it, expect, vi } from 'vite-plus/test';
import { screen } from '@testing-library/react';
import { render } from '@/test/test-utils';
import { SearchResultItem } from '../search-result-item';

vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ organizations: [] }) }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { count?: number }) =>
      options?.count === undefined ? key : `${key}:${options.count}`,
  }),
}));

describe('SearchResultItem', () => {
  it('shows the key, BPM, notes and the first three tags with a count of the rest', () => {
    render(
      <ul>
        <SearchResultItem
          item={{
            id: 1,
            title: 'Amazing Grace',
            artist: 'John Newton',
            musicalKey: 'G',
            bpm: 72,
            notes: 'Capo 2, slower ending',
            tags: ['Hymn', 'Slow', 'Communion', 'Easter', 'Funeral'],
          }}
        />
      </ul>,
    );

    expect(screen.getByTitle('Amazing Grace · John Newton')).toBeInTheDocument();
    expect(screen.getByText('meta.key · meta.bpm')).toBeInTheDocument();
    expect(screen.getByText('Capo 2, slower ending')).toBeInTheDocument();
    for (const tag of ['Hymn', 'Slow', 'Communion']) {
      expect(screen.getByText(tag)).toBeInTheDocument();
    }
    expect(screen.queryByText('Easter')).not.toBeInTheDocument();
    expect(screen.getByText('meta.moreTags:2')).toHaveAttribute('title', 'Easter, Funeral');
  });

  it('separates the key and BPM from the notes with a dot', () => {
    render(
      <ul>
        <SearchResultItem
          item={{ id: 1, title: 'Oceans', musicalKey: 'D', notes: 'Bridge x3', tags: ['Fast'] }}
        />
      </ul>,
    );

    const summaryLine = screen.getByText('Bridge x3').parentElement;
    expect(summaryLine).toHaveTextContent(/^Fast\s*meta\.key\s*·\s*Bridge x3$/);
  });

  it('hides tags, key, BPM and notes in the compact list', () => {
    render(
      <ul>
        <SearchResultItem
          compact
          item={{ id: 1, title: 'Oceans', bpm: 72, notes: 'Bridge x3', tags: ['Fast'] }}
        />
      </ul>,
    );

    expect(screen.getByTitle('Oceans')).toBeInTheDocument();
    expect(screen.queryByText('Bridge x3')).not.toBeInTheDocument();
    expect(screen.queryByText('Fast')).not.toBeInTheDocument();
    expect(screen.queryByText('meta.bpm')).not.toBeInTheDocument();
  });

  it('shows no details when the song has none', () => {
    render(
      <ul>
        <SearchResultItem item={{ id: 1, title: 'Amazing Grace', tags: [] }} />
      </ul>,
    );

    expect(screen.queryByText(/meta\./)).not.toBeInTheDocument();
  });

  it('renders the actions for the song', () => {
    render(
      <ul>
        <SearchResultItem
          item={{ id: 7, title: 'Oceans' }}
          getActions={(item) => <button type="button">open {item.id}</button>}
        />
      </ul>,
    );

    expect(screen.getByRole('button', { name: 'open 7' })).toBeInTheDocument();
  });
});
