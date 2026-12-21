import { sanitizeScheduleItem } from '../sanitizer';

describe('sanitizeScheduleItem', () => {
  it('keeps the BPM and key the teleprompter shows', () => {
    const item = sanitizeScheduleItem({
      id: 5,
      title: 'Song',
      bpm: 72,
      musicalKey: 'G',
      secret: 'hidden',
    });

    expect(item).toMatchObject({ bpm: 72, musicalKey: 'G' });
    expect(item).not.toHaveProperty('secret');
  });

  it('keeps the item type, which receivers use to lay a song out in parts', () => {
    const item = sanitizeScheduleItem({ id: 5, title: 'Song', type: 'song' });

    expect(item).toMatchObject({ type: 'song' });
  });
});
