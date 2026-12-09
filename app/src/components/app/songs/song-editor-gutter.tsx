import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { SongPartLineType } from '@/types';
import { GutterLine } from '@/lib/song-editor-utils';
import MusicalNoteIcon from '@heroicons/react/24/solid/MusicalNoteIcon';
import ChatBubbleLeftIcon from '@heroicons/react/24/solid/ChatBubbleLeftIcon';
import Bars3BottomLeftIcon from '@heroicons/react/24/solid/Bars3BottomLeftIcon';

interface SongEditorGutterProps {
  lines: GutterLine[];
  onToggleLineType: (partIndex: number, lineIndex: number) => void;
}

function LineTypeIcon({ type }: Readonly<{ type: SongPartLineType }>) {
  switch (type) {
    case 'chords':
      return <MusicalNoteIcon className="size-3" />;
    case 'comments':
      return <ChatBubbleLeftIcon className="size-3" />;
    default:
      return <Bars3BottomLeftIcon className="size-3" />;
  }
}

/** One button per editor line, next to it, showing its type and cycling through types. */
export function SongEditorGutter({ lines, onToggleLineType }: Readonly<SongEditorGutterProps>) {
  const { t } = useTranslation('songs');

  return (
    <div className="relative border border-r-0 border-input rounded-l-md shadow-xs dark:bg-input/10 w-8 flex-shrink-0">
      {lines.map((gl) => (
        <button
          key={`g-${gl.partIndex}-${gl.lineIndex}`}
          type="button"
          title={t(`input.lineType.${gl.line.type}`)}
          className={cn(
            'absolute left-0 flex items-center justify-center w-8 cursor-pointer transition-colors',
            'hover:bg-accent text-muted-foreground hover:text-accent-foreground',
            gl.line.manuallySet && 'text-foreground',
            gl.line.type === 'chords' && 'text-primary',
            gl.line.type === 'comments' && 'text-green-600 dark:text-green-600',
          )}
          style={{ top: gl.top, height: gl.height }}
          onClick={() => onToggleLineType(gl.partIndex, gl.lineIndex)}
        >
          <LineTypeIcon type={gl.line.type} />
        </button>
      ))}
    </div>
  );
}
