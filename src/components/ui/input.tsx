import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react';

import { cn } from '@/lib/cn';

const FIELD_CLASSES =
  'w-full rounded border border-border bg-surface-2 px-3.5 text-sm text-foreground ' +
  'transition-colors duration-150 ' +
  'placeholder:text-muted focus:border-primary focus:outline-none';

/** Campo de texto del sistema: panel oscuro, borde que se enciende en lima al foco. */
export function Input({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(FIELD_CLASSES, 'h-11', className)} {...props} />;
}

/** Área de texto multilínea, coherente con `Input`. */
export function Textarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(FIELD_CLASSES, 'min-h-24 py-2.5', className)}
      {...props}
    />
  );
}
