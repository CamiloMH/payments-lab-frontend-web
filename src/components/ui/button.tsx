import type { ButtonHTMLAttributes } from 'react';

import { cn } from '@/lib/cn';

const VARIANT_CLASSES = {
  primary:
    'border-2 border-primary bg-primary text-primary-foreground hover:brightness-90',
  secondary:
    'border-2 border-border-strong bg-transparent text-foreground hover:border-primary hover:text-primary',
  ghost: 'border-2 border-transparent text-foreground hover:bg-surface-2',
  danger: 'border-2 border-danger bg-danger text-white hover:brightness-90',
} as const;

const SIZE_CLASSES = {
  sm: 'h-9 px-4 text-sm',
  md: 'h-11 px-5 text-sm',
  lg: 'h-12 px-6 text-base',
} as const;

export type ButtonVariant = keyof typeof VARIANT_CLASSES;
export type ButtonSize = keyof typeof SIZE_CLASSES;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

/**
 * Botón base del sistema: esquinas casi rectas, borde siempre visible (nunca
 * elevación por sombra), feedback táctil de presión. Sin glass, sin blur.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex select-none items-center justify-center gap-2 rounded font-semibold',
        'transition-[transform,background-color,border-color,color,filter] duration-150',
        'active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100',
        SIZE_CLASSES[size],
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    />
  );
}
