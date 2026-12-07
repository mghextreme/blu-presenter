import { describe, it, expect, vi, beforeEach } from 'vite-plus/test';
import { useState } from 'react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { render } from '@/test/test-utils';
import { TagsInput } from '../tags-input';

const labels = {
  add: 'Add tag',
  search: 'Search tags',
  empty: 'No tags',
  create: (tag: string) => `Create ${tag}`,
  remove: (tag: string) => `Remove ${tag}`,
};

function ControlledTagsInput({
  initial = [],
  onChange,
}: Readonly<{ initial?: string[]; onChange: (tags: string[]) => void }>) {
  const [tags, setTags] = useState(initial);
  return (
    <TagsInput
      value={tags}
      onChange={(next) => {
        setTags(next);
        onChange(next);
      }}
      suggestions={['Christmas', 'Fast']}
      maxTags={20}
      maxTagLength={40}
      labels={labels}
    />
  );
}

describe('TagsInput', () => {
  const user = userEvent.setup({ pointerEventsCheck: 0 });
  const onChange = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('adds a tag picked from the suggestions', async () => {
    render(<ControlledTagsInput onChange={onChange} />);

    await user.click(screen.getByText('Add tag'));
    await user.click(screen.getByRole('option', { name: 'Fast' }));

    expect(onChange).toHaveBeenLastCalledWith(['Fast']);
  });

  it('creates a new tag from the typed text', async () => {
    render(<ControlledTagsInput onChange={onChange} />);

    await user.click(screen.getByText('Add tag'));
    await user.type(screen.getByPlaceholderText('Search tags'), 'Easter');
    await user.click(screen.getByRole('option', { name: 'Create Easter' }));

    expect(onChange).toHaveBeenLastCalledWith(['Easter']);
  });

  it("uses an existing tag's spelling instead of creating a new one", async () => {
    render(<ControlledTagsInput onChange={onChange} />);

    await user.click(screen.getByText('Add tag'));
    await user.type(screen.getByPlaceholderText('Search tags'), 'christmas');

    expect(screen.queryByRole('option', { name: /Create/ })).not.toBeInTheDocument();
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(['Christmas']);
  });

  it('removes a tag', async () => {
    render(<ControlledTagsInput initial={['Fast', 'Christmas']} onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: 'Remove Fast' }));

    expect(onChange).toHaveBeenLastCalledWith(['Christmas']);
    expect(screen.queryByText('Fast')).not.toBeInTheDocument();
  });
});
