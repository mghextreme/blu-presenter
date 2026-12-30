import type { ComponentType, SVGProps } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';

interface ToolbarLinkButtonProps {
  to: string;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
}

/** Shows only the icon when the app header is too narrow for labels (phones, or tablets with the sidebar open). */
export function ToolbarLinkButton({ to, label, Icon }: Readonly<ToolbarLinkButtonProps>) {
  return (
    <Button asChild title={label}>
      <Link to={to}>
        <Icon />
        <span className="@max-3xl:sr-only">{label}</span>
      </Link>
    </Button>
  );
}
