import type { ReactNode } from 'react';
import { Link } from 'react-router';

interface TextLinkProps {
  to: string;
  newTab?: boolean;
  children?: ReactNode;
}

export function TextLink({ to, newTab = false, children }: Readonly<TextLinkProps>) {
  const newTabProps = newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {};

  return (
    <Link to={to} className="text-blue-500 hover:underline" {...newTabProps}>
      {children}
    </Link>
  );
}
