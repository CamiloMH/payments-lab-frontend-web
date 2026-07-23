import { cn } from '@/lib/cn';

export interface LogoProps {
  /** Muestra el wordmark "Payments" junto a la marca. */
  withWordmark?: boolean;
  className?: string;
}

/**
 * Marca de Payments: teja lima con un glifo de "flujo de pago" bidireccional
 * (el pago sale y la confirmación vuelve), más el wordmark en la fuente display.
 */
export function Logo({ withWordmark = true, className }: LogoProps) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded bg-primary text-primary-foreground">
        <svg
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M4 9h13" />
          <path d="M14 6l3 3-3 3" />
          <path d="M20 15H7" />
          <path d="M10 12l-3 3 3 3" />
        </svg>
      </span>
      {withWordmark && (
        <span className="font-display text-lg font-bold tracking-tight text-foreground">
          Payments
        </span>
      )}
    </span>
  );
}
