import { cn } from '@/lib/cn';
import { gradientFromId } from '@/lib/gradient';

export interface GradientThumbProps {
  /** Identificador del producto: define el gradiente de forma determinista. */
  id: string;
  /** Texto opcional del que se toma la inicial mostrada al centro. */
  label?: string;
  className?: string;
}

/**
 * Placeholder de imagen de producto: un gradiente estable derivado del id (no
 * hay imágenes reales en la demo) con la inicial del producto superpuesta.
 */
export function GradientThumb({ id, label, className }: GradientThumbProps) {
  const initial = label?.trim().slice(0, 1).toUpperCase();
  return (
    <div
      className={cn(
        'relative flex items-center justify-center overflow-hidden border-b border-border',
        className,
      )}
      style={{ backgroundImage: gradientFromId(id) }}
      aria-hidden
    >
      {initial && (
        <span className="font-display text-3xl font-bold text-white/85">
          {initial}
        </span>
      )}
      <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
    </div>
  );
}
