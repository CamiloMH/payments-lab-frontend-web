import type { HTMLAttributes } from 'react';

import { cn } from '@/lib/cn';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Añade una interacción de hover (para tarjetas clicables). */
  interactive?: boolean;
}

/**
 * Panel base del sistema: fondo oscuro, borde hairline SIEMPRE visible (el
 * borde comunica la jerarquía, no una sombra). Con `interactive`, el borde se
 * intensifica al hover, sin desplazamiento ni sombra.
 */
export function Card({ interactive = false, className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-lg border border-border bg-surface',
        interactive &&
          'transition-colors duration-200 hover:border-border-strong',
        className,
      )}
      {...props}
    />
  );
}
