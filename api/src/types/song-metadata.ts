export const MUSICAL_KEY_PATTERN = /^[A-G][#b]?m?$/;
export const MAX_BPM = 400;
export const MAX_TAGS = 20;
export const MAX_TAG_LENGTH = 40;
export const MAX_NOTES_LENGTH = 1000;

export function normalizeTags(tags: unknown[]): unknown[] {
  const seen = new Set<string>();
  const normalized: unknown[] = [];
  for (const tag of tags) {
    if (typeof tag !== 'string') {
      normalized.push(tag);
      continue;
    }
    const trimmed = tag.trim();
    const comparable = trimmed.toLowerCase();
    if (trimmed === '' || seen.has(comparable)) {
      continue;
    }
    seen.add(comparable);
    normalized.push(trimmed);
  }
  return normalized;
}

export interface SongMetadata {
  bpm: number | null;
  musicalKey: string | null;
  tags: string[];
  notes: string | null;
}

export function songMetadataOf(
  source: Partial<{ [K in keyof SongMetadata]: SongMetadata[K] | undefined }>,
): SongMetadata {
  return {
    bpm: source.bpm ?? null,
    musicalKey: source.musicalKey || null,
    tags: source.tags ?? [],
    notes: source.notes || null,
  };
}
