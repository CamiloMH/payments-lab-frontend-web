import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

export interface PageHeaderProps {
  /** Sobre-título breve, estilo tag técnico (ej. "SANDBOX"). */
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Acción alineada a la derecha (ej. botón "crear producto"). */
  action?: ReactNode;
  className?: string;
}

/** Encabezado de página: eyebrow mono + título display condensado + descripción + acción. */
export function PageHeader({
  eyebrow,
  title,
  description,
  action,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        'mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <div className="flex flex-col gap-3">
        {eyebrow && (
          <span className="font-mono text-xs font-medium uppercase tracking-[0.15em] text-primary">
            [ {eyebrow} ]
          </span>
        )}
        <h1 className="font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
          {title}
        </h1>
        {description && (
          <p className="max-w-xl text-[15px] text-muted">{description}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
