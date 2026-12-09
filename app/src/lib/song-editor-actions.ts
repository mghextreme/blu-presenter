import { deriveAcronym, detectLineType } from '@/lib/songs';
import {
  EditorCaret,
  IEditorLine,
  IEditorPart,
  createEmptyLine,
  cycleLineType,
  nextLineKey,
  nextPartKey,
  partsShareContent,
} from '@/lib/song-editor-utils';
import { ClipboardPart } from '@/lib/song-editor-clipboard';

// Pure state changes of the song editor. Lines are addressed either by part
// and line index, or by their index among all lines of all parts.

/** Renames the part, and every part with the same lines, deriving the acronym from the name. */
export function renamePart(parts: IEditorPart[], partIndex: number, name: string): IEditorPart[] {
  const changed = parts[partIndex];
  const acronym = name ? deriveAcronym(name) : undefined;
  return parts.map((p, i) =>
    i === partIndex || partsShareContent(changed, p)
      ? { ...p, name: name || undefined, acronym }
      : p,
  );
}

export function setPartAcronym(
  parts: IEditorPart[],
  partIndex: number,
  acronym: string,
): IEditorPart[] {
  return parts.map((p, i) => (i === partIndex ? { ...p, acronym: acronym || undefined } : p));
}

/** Inserts a copy of the part right after it. */
export function duplicatePart(parts: IEditorPart[], partIndex: number): IEditorPart[] {
  const part = parts[partIndex];
  const copy: IEditorPart = {
    key: nextPartKey(),
    name: part.name,
    acronym: part.acronym,
    lines: part.lines.map((l) => ({ ...l })),
  };
  return [...parts.slice(0, partIndex + 1), copy, ...parts.slice(partIndex + 1)];
}

/** Removes the part, unless it is the only one. */
export function removePart(parts: IEditorPart[], partIndex: number): IEditorPart[] {
  return parts.length <= 1 ? parts : parts.filter((_, i) => i !== partIndex);
}

/** Sets the line to the next type, marking it as set manually. */
export function cycleLineTypeAt(
  parts: IEditorPart[],
  partIndex: number,
  lineIndex: number,
): IEditorPart[] {
  return parts.map((p, pi) =>
    pi === partIndex
      ? {
          ...p,
          lines: p.lines.map((l, li) =>
            li === lineIndex ? { ...l, type: cycleLineType(l.type), manuallySet: true } : l,
          ),
        }
      : p,
  );
}

/** Whether the chord lines spell more accidentals as flats than as sharps. */
export function prefersFlats(parts: IEditorPart[]): boolean {
  let sharps = 0;
  let flats = 0;
  for (const line of parts.flatMap((p) => p.lines)) {
    if (line.type !== 'chords') continue;
    sharps += (line.content.match(/[A-G]#/g) ?? []).length;
    flats += (line.content.match(/[A-G]b/g) ?? []).length;
  }
  return flats > sharps;
}

/** Indexes of the chord lines among all lines. */
export function chordLineIndexes(parts: IEditorPart[]): Set<number> {
  const indexes = new Set<number>();
  parts
    .flatMap((p) => p.lines)
    .forEach((line, i) => {
      if (line.type === 'chords') indexes.add(i);
    });
  return indexes;
}

/** Applies `transform` to the content of the lines at `lineIndexes`. */
export function transformLines(
  parts: IEditorPart[],
  lineIndexes: Set<number>,
  transform: (content: string) => string,
): IEditorPart[] {
  let index = 0;
  return parts.map((part) => ({
    ...part,
    lines: part.lines.map((line) =>
      lineIndexes.has(index++) ? { ...line, content: transform(line.content) } : line,
    ),
  }));
}

function locateLine(parts: IEditorPart[], lineIndex: number) {
  let remaining = lineIndex;
  for (let partIndex = 0; partIndex < parts.length; partIndex++) {
    const count = parts[partIndex].lines.length;
    if (remaining < count) return { partIndex, lineIndex: remaining };
    remaining -= count;
  }
  const partIndex = parts.length - 1;
  return { partIndex, lineIndex: parts[partIndex].lines.length - 1 };
}

/** The line with new content, its type detected again unless it was set manually. */
function withContent(line: IEditorLine, content: string): IEditorLine {
  return line.manuallySet
    ? { ...line, content }
    : { ...line, content, type: detectLineType(content) };
}

function toEditorLine(line: ClipboardPart['lines'][number]): IEditorLine {
  return { key: nextLineKey(), ...line };
}

/** Removes the text between `start` and `end`, merging the parts in between into the first. */
export function deleteRange(
  parts: IEditorPart[],
  start: EditorCaret,
  end: EditorCaret,
): IEditorPart[] {
  const from = locateLine(parts, start.lineIndex);
  const to = locateLine(parts, end.lineIndex);
  const startPart = parts[from.partIndex];
  const startLine = startPart.lines[from.lineIndex];
  const endLine = parts[to.partIndex].lines[to.lineIndex];

  const joined = withContent(
    startLine,
    startLine.content.slice(0, start.offset) + endLine.content.slice(end.offset),
  );
  const merged: IEditorPart = {
    ...startPart,
    lines: [
      ...startPart.lines.slice(0, from.lineIndex),
      joined,
      ...parts[to.partIndex].lines.slice(to.lineIndex + 1),
    ],
  };
  return [...parts.slice(0, from.partIndex), merged, ...parts.slice(to.partIndex + 1)];
}

/**
 * Like `deleteRange`, but when the range covers whole parts they are removed
 * rather than left empty, as a cut moves them. Returns the caret where the
 * removed text was.
 */
export function cutRange(
  parts: IEditorPart[],
  start: EditorCaret,
  end: EditorCaret,
): { parts: IEditorPart[]; caret: EditorCaret } {
  const from = locateLine(parts, start.lineIndex);
  const to = locateLine(parts, end.lineIndex);
  const lastPart = parts[to.partIndex];
  const coversWholeParts =
    from.lineIndex === 0 &&
    start.offset === 0 &&
    to.lineIndex === lastPart.lines.length - 1 &&
    end.offset >= lastPart.lines[to.lineIndex].content.length;
  if (!coversWholeParts) return { parts: deleteRange(parts, start, end), caret: start };

  const remaining = [...parts.slice(0, from.partIndex), ...parts.slice(to.partIndex + 1)];
  if (remaining.length === 0) {
    return {
      parts: [{ key: nextPartKey(), lines: [createEmptyLine()] }],
      caret: { lineIndex: 0, offset: 0 },
    };
  }
  if (to.partIndex + 1 < parts.length)
    return { parts: remaining, caret: { lineIndex: start.lineIndex, offset: 0 } };

  const previousLines = parts[from.partIndex - 1].lines;
  return {
    parts: remaining,
    caret: {
      lineIndex: start.lineIndex - 1,
      offset: previousLines[previousLines.length - 1].content.length,
    },
  };
}

/**
 * Inserts pasted parts at the caret. A single unnamed part is inserted as
 * lines of text into the current part. Otherwise the current part is split
 * at the caret and the pasted parts go in between, keeping their names,
 * acronyms and line types; a half with no lines is left out. Returns the
 * caret at the end of the pasted content.
 */
export function insertParts(
  parts: IEditorPart[],
  caret: EditorCaret,
  pasted: ClipboardPart[],
): { parts: IEditorPart[]; caret: EditorCaret } {
  const at = locateLine(parts, caret.lineIndex);
  const part = parts[at.partIndex];
  const line = part.lines[at.lineIndex];
  const before = line.content.slice(0, caret.offset);
  const after = line.content.slice(caret.offset);
  const firstLineIndex = caret.lineIndex - at.lineIndex;

  if (pasted.length === 1 && !pasted[0].name) {
    const inserted = pasted[0].lines;
    if (inserted.length === 0) return { parts, caret };
    const last = inserted[inserted.length - 1];
    const lines =
      inserted.length === 1
        ? [withContent(line, before + last.content + after)]
        : [
            withContent(line, before + inserted[0].content),
            ...inserted.slice(1, -1).map(toEditorLine),
            withContent(toEditorLine(last), last.content + after),
          ];
    const updated = {
      ...part,
      lines: [
        ...part.lines.slice(0, at.lineIndex),
        ...lines,
        ...part.lines.slice(at.lineIndex + 1),
      ],
    };
    return {
      parts: parts.map((p, i) => (i === at.partIndex ? updated : p)),
      caret: {
        lineIndex: caret.lineIndex + lines.length - 1,
        offset: (inserted.length === 1 ? before.length : 0) + last.content.length,
      },
    };
  }

  const headLines = [
    ...part.lines.slice(0, at.lineIndex),
    ...(before ? [withContent(line, before)] : []),
  ];
  const tailLines = [
    ...(after ? [{ ...withContent(line, after), key: before ? nextLineKey() : line.key }] : []),
    ...part.lines.slice(at.lineIndex + 1),
  ];
  const head = headLines.length > 0 ? [{ ...part, lines: headLines }] : [];
  const tail =
    tailLines.length === 0
      ? []
      : head.length > 0
        ? [{ key: nextPartKey(), lines: tailLines }]
        : [{ ...part, lines: tailLines }];
  const inserted: IEditorPart[] = pasted.map((p) => ({
    key: nextPartKey(),
    name: p.name,
    acronym: p.acronym,
    lines: p.lines.length > 0 ? p.lines.map(toEditorLine) : [createEmptyLine()],
  }));

  const lastInserted = inserted[inserted.length - 1].lines;
  const insertedLineCount = inserted.reduce((count, p) => count + p.lines.length, 0);
  return {
    parts: [
      ...parts.slice(0, at.partIndex),
      ...head,
      ...inserted,
      ...tail,
      ...parts.slice(at.partIndex + 1),
    ],
    caret: {
      lineIndex: firstLineIndex + headLines.length + insertedLineCount - 1,
      offset: lastInserted[lastInserted.length - 1].content.length,
    },
  };
}
