import { BrandMark } from '@ee/ui';
import type { ReactNode } from 'react';

export function AppBar({ title = 'Entrega Express', subtitle, action }: { title?: string; subtitle?: string; action?: ReactNode }) {
  return (
    <header className="app-top">
      <BrandMark size={34} radius={9} />
      <div>
        <b>{title}</b>
        {subtitle && <small>{subtitle}</small>}
      </div>
      {action && <div className="app-top-action">{action}</div>}
    </header>
  );
}
