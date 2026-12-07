export const badgeColors = [
  'color-6',
  'color-1',
  'color-2',
  'color-3',
  'color-4',
  'color-5',
] as const;

/** The same tag gets the same color on every screen, whatever its casing. */
export function tagColor(tag: string): (typeof badgeColors)[number] {
  let hash = 0;
  for (const char of tag.toLowerCase()) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) | 0;
  }
  return badgeColors[Math.abs(hash) % badgeColors.length];
}
