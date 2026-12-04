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
});
