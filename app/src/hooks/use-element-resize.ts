import { RefObject, useEffect, useEffectEvent } from 'react';

/**
 * Calls onResize once on mount and whenever the element's box changes size. The observer
 * comes from the element's own window, so it also works in popped-out projector windows.
 */
export function useElementResize(ref: RefObject<HTMLElement | null>, onResize: () => void) {
  const handleResize = useEffectEvent(onResize);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    handleResize();
    const ownerWindow = element.ownerDocument.defaultView ?? window;
    const observer = new ownerWindow.ResizeObserver(() => handleResize());
    observer.observe(element);

    return () => observer.disconnect();
  }, [ref]);
}
