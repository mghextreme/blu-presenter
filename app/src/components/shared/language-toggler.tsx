import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Button } from '../ui/button';
import { useState } from 'react';
import { languageOptions } from './languages';
import i18next from 'i18next';
import ChevronDownIcon from '@heroicons/react/24/solid/ChevronDownIcon';
import { Command, CommandGroup, CommandItem } from '../ui/command';
import { useTranslation } from 'react-i18next';

type LanguageTogglerProps = {
  variant?: 'ghost' | 'outline';
};

export function LanguageToggler({ variant = 'outline' }: Readonly<LanguageTogglerProps>) {
  const { t } = useTranslation('navbar');
  const curLang = i18next.resolvedLanguage || 'en';

  const [open, setOpen] = useState(false);
  const languageListId = 'language-selector-list';

  const setValue = (lang: string) => {
    void i18next.changeLanguage(lang);
  };

  const CurrentFlag = languageOptions.find((lang) => lang.value === curLang)?.Flag;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant={variant}
          role="combobox"
          aria-expanded={open}
          aria-controls={languageListId}
          className="w-auto justify-between"
          title={t('language.title')}
        >
          {CurrentFlag && <CurrentFlag className="size-3 me-2" />}
          <ChevronDownIcon className="size-3 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-0">
        <Command>
          <CommandGroup id={languageListId}>
            {languageOptions.map((lang) => (
              <CommandItem
                key={lang.value}
                value={lang.value}
                onSelect={(currentValue) => {
                  setValue(currentValue);
                  setOpen(false);
                }}
              >
                <lang.Flag className="size-3 me-2" />
                {lang.label}
              </CommandItem>
            ))}
          </CommandGroup>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
