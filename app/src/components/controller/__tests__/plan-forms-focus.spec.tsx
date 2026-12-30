import { describe, it, expect, vi } from 'vite-plus/test';
import { render, screen } from '@testing-library/react';
import { PlanText } from '../plan-text';
import { PlanComment } from '../plan-comment';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

vi.mock('@/hooks/useController', () => ({
  useController: () => ({ addToSchedule: vi.fn(), setScheduleItem: vi.fn() }),
}));

describe('plan forms', () => {
  it('focuses the title when the text form opens', () => {
    render(<PlanText />);

    expect(screen.getByLabelText('plan.text.input.title')).toHaveFocus();
  });

  it('focuses the title when the comment form opens', () => {
    render(<PlanComment />);

    expect(screen.getByLabelText('plan.comment.input.title')).toHaveFocus();
  });
});
