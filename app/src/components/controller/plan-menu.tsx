import { ComponentType, SVGProps } from 'react';
import { Button } from '@/components/ui/button';
import { PlanPage } from '@/types';

export type PlanMenuEntry = {
  page: PlanPage;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
};

type PlanMenuProps = {
  entries: PlanMenuEntry[];
  onSelect: (page: PlanPage) => void;
};

export function PlanMenu({ entries, onSelect }: Readonly<PlanMenuProps>) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {entries.map(({ page, label, Icon }) => (
        <Button
          key={page}
          type="button"
          variant="outline"
          size="none"
          className="flex-col gap-3 h-28 p-3 whitespace-normal text-center"
          onClick={() => onSelect(page)}
        >
          <Icon className="size-9" />
          {label}
        </Button>
      ))}
    </div>
  );
}
