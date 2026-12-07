import { describe, it, expect } from 'vite-plus/test';
import { badgeColors, tagColor } from '../badge-colors';

describe('tagColor', () => {
  it('gives a tag the same color whatever its casing', () => {
    expect(tagColor('Christmas')).toBe(tagColor('CHRISTMAS'));
    expect(tagColor('Christmas')).toBe(tagColor('christmas'));
  });

  it('uses the organization badge palette', () => {
    for (const tag of ['Fast', 'Slow', 'Christmas', 'Easter', 'Communion', '']) {
      expect(badgeColors).toContain(tagColor(tag));
    }
  });

  it('spreads different tags across the palette', () => {
    const tags = ['Fast', 'Slow', 'Christmas', 'Easter', 'Communion', 'Opening', 'Kids', 'Hymn'];
    expect(new Set(tags.map(tagColor)).size).toBeGreaterThan(1);
  });
});
