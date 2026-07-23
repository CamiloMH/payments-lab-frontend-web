import { cn } from '@/lib/cn';

/** Indicador de progreso indeterminado (anillo giratorio). Hereda el color con `currentColor`. */
export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'spinner inline-block h-4 w-4 rounded-full border-2 border-current border-t-transparent',
        className,
      )}
      aria-hidden
    />
  );
}
