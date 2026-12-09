import { describe, it, expect } from 'vite-plus/test';
import { toScheduleMedia } from '../to-schedule-media';

describe('toScheduleMedia', () => {
  const stored = { mediaKey: 'k', fileName: 'intro.mp4', mimeType: 'video/mp4' };

  it('shows the file in a single slide', () => {
    const item = toScheduleMedia(stored);

    expect(item.slides).toHaveLength(1);
    expect(item.slides[0].content).toEqual([{ type: 'media', mediaKey: 'k', kind: 'video' }]);
  });

  it('treats images as images', () => {
    const item = toScheduleMedia({ ...stored, mimeType: 'image/png' });

    expect(item.slides[0].content).toEqual([expect.objectContaining({ kind: 'image' })]);
  });

  it('is titled after the file unless a title was saved', () => {
    expect(toScheduleMedia(stored).title).toBe('intro.mp4');
    expect(toScheduleMedia({ ...stored, title: 'Welcome video' }).title).toBe('Welcome video');
  });
});
