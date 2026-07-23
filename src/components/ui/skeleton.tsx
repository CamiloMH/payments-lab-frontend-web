import type { HTMLAttributes } from 'react';

import { cn } from '@/lib/cn';

/** Placeholder de carga con barrido de brillo (reemplaza los textos "Cargando…" sueltos). */
export function Skeleton({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('skeleton rounded', className)} aria-hidden {...props} />
  );
}
