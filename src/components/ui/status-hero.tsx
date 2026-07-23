import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

const TONE_CLASSES = {
  neutral: 'border-border text-muted',
  success: 'border-success/40 text-success',
  danger: 'border-danger/40 text-danger',
  warning: 'border-warning/40 text-warning',
  primary: 'border-primary/50 text-primary',
} as const;

export type StatusTone = keyof typeof TONE_CLASSES;

export interface StatusHeroProps {
  tone: StatusTone;
  /** Icono central (hereda el color del tono vía `currentColor`). */
  icon: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Acciones (botones/links) bajo el título. */
  children?: ReactNode;
}

/** Encabezado de resultado: icono en panel bordeado + título display + acciones. */
export function StatusHero({
  tone,
  icon,
  title,
  description,
  children,
}: StatusHeroProps) {
  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <span
        className={cn(
          'grid h-20 w-20 place-items-center rounded-full border-2 bg-surface [&>svg]:h-9 [&>svg]:w-9 animate-pop-check',
          TONE_CLASSES[tone],
        )}
      >
        {icon}
      </span>
      <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
        {title}
      </h2>
      {description && (
        <p className="max-w-sm text-[15px] text-muted">{description}</p>
      )}
      {children && (
        <div className="mt-2 flex flex-col items-center gap-3">{children}</div>
      )}
    </div>
  );
}
