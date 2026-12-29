import { describe, it, expect, vi, beforeAll } from 'vite-plus/test';
import { fireEvent, screen } from '@testing-library/react';
import { render } from '@/test/test-utils';
import { PreviewResizer } from '../preview-resizer';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

const renderResizer = () => {
  const onResize = vi.fn();
  const onReset = vi.fn();
  render(
    <PreviewResizer
      height={200}
      minHeight={60}
      maxHeight={300}
      onResize={onResize}
      onReset={onReset}
    />,
  );
  return { onResize, onReset, handle: screen.getByRole('separator') };
};

describe('PreviewResizer', () => {
  beforeAll(() => {
    // jsdom has no pointer capture.
    if (!('setPointerCapture' in Element.prototype)) {
      Object.assign(Element.prototype, { setPointerCapture: vi.fn() });
    }
  });

  it('resizes while dragging, within the minimum and maximum height', () => {
    const { onResize, onReset, handle } = renderResizer();

    fireEvent.pointerDown(handle, { clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientY: 60, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientY: 400, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientY: -400, pointerId: 1 });
    fireEvent.pointerUp(handle, { clientY: -400, pointerId: 1 });

    expect(onResize.mock.calls.map(([height]) => height)).toEqual([160, 300, 60]);
    expect(onReset).not.toHaveBeenCalled();
  });

  it('resets to the full height when clicked without dragging', () => {
    const { onResize, onReset, handle } = renderResizer();

    fireEvent.pointerDown(handle, { clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientY: 101, pointerId: 1 });
    fireEvent.pointerUp(handle, { clientY: 101, pointerId: 1 });

    expect(onReset).toHaveBeenCalledOnce();
    expect(onResize).not.toHaveBeenCalled();
  });

  it('resizes with the arrow keys and resets with Enter', () => {
    const { onResize, onReset, handle } = renderResizer();

    fireEvent.keyDown(handle, { key: 'ArrowUp' });
    fireEvent.keyDown(handle, { key: 'ArrowDown' });
    fireEvent.keyDown(handle, { key: 'Enter' });

    expect(onResize.mock.calls.map(([height]) => height)).toEqual([184, 216]);
    expect(onReset).toHaveBeenCalledOnce();
  });

  it('reports its size as a percentage of the full height', () => {
    const { handle } = renderResizer();

    expect(handle).toHaveAttribute('aria-valuenow', '67');
    expect(handle).toHaveAttribute('aria-valuemin', '20');
  });
});
