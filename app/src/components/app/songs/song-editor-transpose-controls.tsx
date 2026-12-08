import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

interface SongEditorTransposeControlsProps {
  showFlats: boolean;
  onTranspose: (semitones: number) => void;
  onSwapAccidentals: () => void;
}

const buttonClassName =
  'flex items-center justify-center h-7 rounded border border-input bg-background hover:bg-accent text-sm transition-colors cursor-pointer';

// Buttons keep the focus (and the selection) in the editor, so a selected passage can be transposed.
const keepEditorFocus = (e: React.MouseEvent) => e.preventDefault();

export function SongEditorTransposeControls({
  showFlats,
  onTranspose,
  onSwapAccidentals,
}: Readonly<SongEditorTransposeControlsProps>) {
  const { t } = useTranslation('songs');

  return (
    <div className="flex items-center gap-1 ml-auto">
      <button
        type="button"
        title={t('input.transpose.down')}
        className={cn(buttonClassName, 'w-7 font-bold')}
        onMouseDown={keepEditorFocus}
        onClick={() => onTranspose(-1)}
      >
        -
      </button>
      <button
        type="button"
        title={t('input.transpose.swap')}
        className={cn(buttonClassName, 'px-2')}
        onMouseDown={keepEditorFocus}
        onClick={onSwapAccidentals}
      >
        <span className="font-semibold tracking-tight">{showFlats ? '♭' : '♯'}</span>
      </button>
      <button
        type="button"
        title={t('input.transpose.up')}
        className={cn(buttonClassName, 'w-7 font-bold')}
        onMouseDown={keepEditorFocus}
        onClick={() => onTranspose(1)}
      >
        +
      </button>
    </div>
  );
}
