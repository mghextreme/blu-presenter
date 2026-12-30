import { PointerEvent, useRef } from 'react';

const MIN_DISTANCE_PX = 50;
/** How much more horizontal than vertical a gesture must be, so scrolling isn't taken for a swipe. */
const MIN_HORIZONTAL_RATIO = 1.5;
const IGNORED_TARGETS = 'button, a, input, select, textarea, [role="separator"], [role="combobox"]';

interface HorizontalSwipeHandlers {
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
}

/** Pointer handlers that call back on a horizontal touch swipe; mouse drags are left alone. */
export function useHorizontalSwipe({ onSwipeLeft, onSwipeRight }: HorizontalSwipeHandlers) {
  const start = useRef<{ x: number; y: number } | null>(null);

  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      const startsOnControl = (event.target as Element).closest(IGNORED_TARGETS);
      start.current =
        event.pointerType === 'touch' && !startsOnControl
          ? { x: event.clientX, y: event.clientY }
          : null;
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      if (!start.current) return;
      const deltaX = event.clientX - start.current.x;
      const deltaY = event.clientY - start.current.y;
      start.current = null;

      if (Math.abs(deltaX) < MIN_DISTANCE_PX) return;
      if (Math.abs(deltaX) < Math.abs(deltaY) * MIN_HORIZONTAL_RATIO) return;
      if (deltaX < 0) onSwipeLeft();
      else onSwipeRight();
    },
    onPointerCancel: () => {
      start.current = null;
    },
  };
}
