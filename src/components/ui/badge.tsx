import type { HTMLAttributes } from 'react';

import { cn } from '@/lib/cn';

const TONE_CLASSES = {
  neutral: 'border-border text-muted',
  success: 'border-success/40 text-success',
  danger: 'border-danger/40 text-danger',
  warning: 'border-warning/40 text-warning',
  primary: 'border-primary/50 text-primary',
} as const;

const DOT_CLASSES = {
  neutral: 'bg-muted',
  success: 'bg-success',
  danger: 'bg-danger',
  warning: 'bg-warning',
  primary: 'bg-primary',
} as const;

export type BadgeTone = keyof typeof TONE_CLASSES;

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  /** Muestra un punto de estado; con `live`, además pulsa (indicador "en vivo"). */
  dot?: boolean;
  live?: boolean;
}

/** Tag técnico mono (estilo `[LIVE ADAPTER]`): borde visible, texto uppercase espaciado. */
export function Badge({
  tone = 'neutral',
  dot = false,
  live = false,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider',
        TONE_CLASSES[tone],
        className,
      )}
      {...props}
    >
      {(dot || live) && (
        <span
          className={cn(
            'h-1.5 w-1.5 rounded-full',
            DOT_CLASSES[tone],
            live && 'pulse-dot',
          )}
          aria-hidden
        />
      )}
      {children}
    </span>
  );
}
