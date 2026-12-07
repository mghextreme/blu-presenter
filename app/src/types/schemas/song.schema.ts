import { z } from 'zod';

export const MAX_BPM = 400;
export const MAX_MUSICAL_KEY_LENGTH = 4;
export const MAX_NOTES_LENGTH = 1000;
export const MAX_TAGS = 20;
export const MAX_TAG_LENGTH = 40;
import { SONG_PART_LINE_TYPES } from '@/types/song-part.interface';

const BlockSchema = z.object({
  id: z.number().optional(),
  name: z.string().optional(),
  acronym: z.string().optional(),
  lines: z.array(
    z.object({
      type: z.enum(SONG_PART_LINE_TYPES),
      content: z.string(),
    }),
  ),
});

export const SongSchema = z.object({
  id: z.number(),
  title: z.string().min(2),
  language: z.enum(['en', 'pt', 'es', 'fr', 'de', 'it']).optional(),
  artist: z.string().min(2).optional().or(z.literal('')),
  blocks: z.array(BlockSchema),
  references: z.array(
    z.object({
      name: z.string().optional(),
      url: z.url({ protocol: /^https?$/ }),
    }),
  ),
  bpm: z.number().int().min(1).max(MAX_BPM).nullable().optional(),
  musicalKey: z.string().max(MAX_MUSICAL_KEY_LENGTH).optional(),
  tags: z.array(z.string().max(MAX_TAG_LENGTH)).max(MAX_TAGS).optional(),
  notes: z.string().max(MAX_NOTES_LENGTH).optional(),
});
