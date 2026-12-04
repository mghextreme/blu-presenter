import { useId, useState } from 'react';
import PlusIcon from '@heroicons/react/24/solid/PlusIcon';
import XMarkIcon from '@heroicons/react/24/solid/XMarkIcon';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { TagBadge } from './tag-badge';

interface TagsInputProps {
  value: string[];
  onChange: (tags: string[]) => void;
  suggestions: string[];
  maxTags: number;
  maxTagLength: number;
  labels: {
    add: string;
    search: string;
    empty: string;
    create: (tag: string) => string;
    remove: (tag: string) => string;
  };
}

const sameTag = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export function TagsInput({
  value,
  onChange,
  suggestions,
  maxTags,
  maxTagLength,
  labels,
}: Readonly<TagsInputProps>) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const listId = useId();

  const typed = search.trim();
  const matching = suggestions.filter(
    (tag) =>
      !value.some((selected) => sameTag(selected, tag)) &&
      tag.toLowerCase().includes(typed.toLowerCase()),
  );
  const canCreate =
    typed !== '' && ![...suggestions, ...value].some((existing) => sameTag(existing, typed));

  const add = (tag: string) => {
    const spelling = suggestions.find((suggestion) => sameTag(suggestion, tag)) ?? tag;
    if (!value.some((selected) => sameTag(selected, spelling))) {
      onChange([...value, spelling]);
    }
    setSearch('');
  };

  const remove = (tag: string) => onChange(value.filter((selected) => selected !== tag));

  return (
    <div className="flex flex-wrap items-center gap-2">
      {value.map((tag) => (
        <TagBadge key={tag} tag={tag} className="pe-1">
          <button
            type="button"
            aria-label={labels.remove(tag)}
            className="rounded-sm opacity-70 hover:opacity-100 cursor-pointer"
            onClick={() => remove(tag)}
          >
            <XMarkIcon className="size-3" />
          </button>
        </TagBadge>
      ))}
      {value.length < maxTags && (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              role="combobox"
              aria-expanded={open}
              aria-controls={listId}
            >
              <PlusIcon className="size-3" />
              {labels.add}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="p-0" align="start">
            <Command shouldFilter={false}>
              <CommandInput
                placeholder={labels.search}
                value={search}
                onValueChange={setSearch}
                maxLength={maxTagLength}
                className="h-9"
              />
              <CommandList id={listId}>
                <CommandEmpty>{labels.empty}</CommandEmpty>
                <CommandGroup>
                  {matching.map((tag) => (
                    <CommandItem key={tag} value={tag} onSelect={() => add(tag)}>
                      <TagBadge tag={tag} />
                    </CommandItem>
                  ))}
                  {canCreate && (
                    <CommandItem value={`create:${typed}`} onSelect={() => add(typed)}>
                      {labels.create(typed)}
                    </CommandItem>
                  )}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}
