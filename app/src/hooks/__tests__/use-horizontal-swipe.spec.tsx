import { describe, it, expect, vi } from 'vite-plus/test';
import { fireEvent, screen } from '@testing-library/react';
import { render } from '@/test/test-utils';
import { useHorizontalSwipe } from '../use-horizontal-swipe';

function SwipeArea({
  onSwipeLeft,
  onSwipeRight,
}: {
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
}) {
  const handlers = useHorizontalSwipe({ onSwipeLeft, onSwipeRight });
  return (
    <div data-testid="area" {...handlers}>
      <button>Close</button>
    </div>
  );
}

const renderArea = () => {
  const onSwipeLeft = vi.fn();
  const onSwipeRight = vi.fn();
  render(<SwipeArea onSwipeLeft={onSwipeLeft} onSwipeRight={onSwipeRight} />);
  return { onSwipeLeft, onSwipeRight, area: screen.getByTestId('area') };
};

const swipe = (
  target: Element,
  from: [number, number],
  to: [number, number],
  pointerType = 'touch',
) => {
  fireEvent.pointerDown(target, { pointerType, clientX: from[0], clientY: from[1] });
  fireEvent.pointerUp(target, { pointerType, clientX: to[0], clientY: to[1] });
};

describe('useHorizontalSwipe', () => {
  it('reports a swipe to the left or the right', () => {
    const { onSwipeLeft, onSwipeRight, area } = renderArea();

    swipe(area, [200, 100], [100, 110]);
    swipe(area, [100, 100], [220, 90]);

    expect(onSwipeLeft).toHaveBeenCalledOnce();
    expect(onSwipeRight).toHaveBeenCalledOnce();
  });

  it('ignores short, mostly vertical and mouse gestures', () => {
    const { onSwipeLeft, onSwipeRight, area } = renderArea();

    swipe(area, [200, 100], [170, 100]);
    swipe(area, [200, 100], [120, 220]);
    swipe(area, [200, 100], [50, 100], 'mouse');

    expect(onSwipeLeft).not.toHaveBeenCalled();
    expect(onSwipeRight).not.toHaveBeenCalled();
  });

  it('ignores gestures that start on a button', () => {
    const { onSwipeLeft } = renderArea();

    swipe(screen.getByRole('button'), [200, 100], [50, 100]);

    expect(onSwipeLeft).not.toHaveBeenCalled();
  });
});
