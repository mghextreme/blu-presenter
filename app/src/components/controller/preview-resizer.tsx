import { KeyboardEvent, PointerEvent, useRef } from 'react';
import { useTranslation } from 'react-i18next';

/** Pointer movement below this is a click, which resets the size, not a drag. */
const DRAG_THRESHOLD_PX = 3;
const KEYBOARD_STEP_PX = 16;

type PreviewResizerProps = {
  height: number;
  minHeight: number;
  maxHeight: number;
  onResize: (height: number) => void;
  onReset: () => void;
};

export function PreviewResizer({
  height,
  minHeight,
  maxHeight,
  onResize,
  onReset,
}: Readonly<PreviewResizerProps>) {
  const { t } = useTranslation('controller');
  const drag = useRef<{ startY: number; startHeight: number; moved: boolean } | null>(null);

  const clamp = (value: number) => Math.min(maxHeight, Math.max(minHeight, value));

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { startY: event.clientY, startHeight: height, moved: false };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const deltaY = event.clientY - drag.current.startY;
    if (Math.abs(deltaY) >= DRAG_THRESHOLD_PX) drag.current.moved = true;
    if (drag.current.moved) onResize(clamp(drag.current.startHeight + deltaY));
  };
  const onPointerUp = () => {
    if (drag.current && !drag.current.moved) onReset();
    drag.current = null;
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const changes: Record<string, () => void> = {
      ArrowUp: () => onResize(clamp(height - KEYBOARD_STEP_PX)),
      ArrowDown: () => onResize(clamp(height + KEYBOARD_STEP_PX)),
      Home: () => onResize(minHeight),
      End: onReset,
      Enter: onReset,
    };
    const change = changes[event.key];
    if (!change) return;
    // Keeps the controller's slide hotkeys and page scrolling out of it.
    event.preventDefault();
    event.stopPropagation();
    change();
  };

  const percent = maxHeight > 0 ? Math.round((height / maxHeight) * 100) : 100;

  return (
    <div
      role="separator"
      aria-orientation="horizontal"
      aria-label={t('preview.resize')}
      aria-valuemin={maxHeight > 0 ? Math.round((minHeight / maxHeight) * 100) : 0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={`${percent}%`}
      title={t('preview.resize')}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (drag.current = null)}
      onKeyDown={onKeyDown}
      className="group flex h-4 pointer-coarse:h-8 cursor-row-resize touch-none items-center justify-center rounded outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <div className="h-1 w-12 rounded-full bg-border transition-colors group-hover:bg-primary group-focus-visible:bg-primary" />
    </div>
  );
}
