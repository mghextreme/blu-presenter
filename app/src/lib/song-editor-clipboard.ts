import { z } from 'zod';
import { SONG_PART_LINE_TYPES } from '@/types';
import { detectLineType, parseSongBlocks, stripInvisibleChars } from '@/lib/songs';
import { EditorCaret, IEditorPart } from '@/lib/song-editor-utils';

/** Lets parts copied in the editor paste back with their names, acronyms and line types. */
export const SONG_PARTS_MIME = 'application/x-blu-song-parts';

const ClipboardPartsSchema = z.array(
  z.object({
    name: z.string().optional(),
    acronym: z.string().optional(),
    lines: z.array(
      z.object({
        content: z.string(),
        type: z.enum(SONG_PART_LINE_TYPES),
        manuallySet: z.boolean(),
      }),
    ),
  }),
);

export type ClipboardPart = z.infer<typeof ClipboardPartsSchema>[number];

/**
 * The parts between `start` and `end`, cutting the first and last lines at
 * those offsets. Only parts copied whole keep their name and acronym, so
 * copying a few lines of a part doesn't paste as a new part.
 */
export function copyParts(
  parts: IEditorPart[],
  start: EditorCaret,
  end: EditorCaret,
): ClipboardPart[] {
  const copied: ClipboardPart[] = [];
  let firstIndex = 0;

  for (const part of parts) {
    const lastIndex = firstIndex + part.lines.length - 1;
    if (lastIndex >= start.lineIndex && firstIndex <= end.lineIndex) {
      const lines = part.lines.flatMap((line, i) => {
        const index = firstIndex + i;
        if (index < start.lineIndex || index > end.lineIndex) return [];
        const from = index === start.lineIndex ? start.offset : 0;
        const to = index === end.lineIndex ? end.offset : line.content.length;
        return [
          { content: line.content.slice(from, to), type: line.type, manuallySet: line.manuallySet },
        ];
      });
      const startsWhole = firstIndex > start.lineIndex || start.offset === 0;
      const endsWhole =
        lastIndex < end.lineIndex || end.offset >= part.lines[part.lines.length - 1].content.length;
      copied.push(
        startsWhole && endsWhole ? { name: part.name, acronym: part.acronym, lines } : { lines },
      );
    }
    firstIndex = lastIndex + 1;
  }

  return copied;
}

function isInlineText(copied: ClipboardPart[]): boolean {
  return copied.length === 1 && !copied[0].name;
}

/**
 * Plain text for other apps, in the format Import reads: parts separated by a
 * blank line, each named part preceded by a `[Name]` line. Blank lines inside
 * a part are left out, as they would split it. Text from a single unnamed part
 * is copied as is.
 */
export function toPlainText(copied: ClipboardPart[]): string {
  if (isInlineText(copied)) return copied[0].lines.map((l) => l.content).join('\n');

  return copied
    .map((part) =>
      [
        ...(part.name ? [`[${part.name}]`] : []),
        ...part.lines.map((l) => l.content).filter((content) => content.trim() !== ''),
      ].join('\n'),
    )
    .filter((text) => text !== '')
    .join('\n\n');
}

/**
 * Reads pasted plain text the way Import does: blank lines separate parts and
 * `[Name]` lines name them. Text that is a single unnamed part is kept line
 * by line, including its leading and trailing line breaks.
 */
export function fromPlainText(text: string): ClipboardPart[] {
  const lines = stripInvisibleChars(text).replace(/\r\n?/g, '\n').split('\n');
  const blocks = parseSongBlocks(lines);

  if (blocks.length <= 1 && !blocks[0]?.name) {
    return [
      {
        lines: lines.map((content) => ({
          content,
          type: detectLineType(content),
          manuallySet: false,
        })),
      },
    ];
  }

  return blocks.map((block) => ({
    name: block.name,
    acronym: block.acronym,
    lines: block.lines.map((line) => ({ ...line, manuallySet: false })),
  }));
}

export function writeClipboard(data: Pick<DataTransfer, 'setData'>, copied: ClipboardPart[]) {
  data.setData(SONG_PARTS_MIME, JSON.stringify(copied));
  data.setData('text/plain', toPlainText(copied));
}

export function readClipboard(data: Pick<DataTransfer, 'getData'>): ClipboardPart[] {
  const parts = data.getData(SONG_PARTS_MIME);
  if (parts) {
    try {
      const parsed = ClipboardPartsSchema.safeParse(JSON.parse(parts));
      if (parsed.success) return parsed.data;
    } catch {
      // Not ours after all: fall back to the plain text
    }
  }
  return fromPlainText(data.getData('text/plain'));
}
