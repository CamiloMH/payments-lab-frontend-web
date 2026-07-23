import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

export interface SegmentedOptionProps {
  /** `name` del grupo de radios. */
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  /** Icono/indicador decorativo (aria-hidden; no afecta el nombre accesible). */
  icon?: ReactNode;
  /**
   * Contenido de la opción. Debe ser el ÚNICO texto del label para que su
   * nombre accesible sea exactamente esa etiqueta (lo consumen los tests con
   * `getByLabelText`). Info secundaria va fuera del label.
   */
  children: ReactNode;
}

/**
 * Opción seleccionable estilo "radio-card": un `<input type=radio>` visualmente
 * oculto envuelto por un `<label>`, con borde que cambia a lima cuando está
 * seleccionada. Sin sombra, sin blur: solo cambio de borde y tinte de fondo.
 */
export function SegmentedOption({
  name,
  value,
  checked,
  onChange,
  disabled = false,
  icon,
  children,
}: SegmentedOptionProps) {
  return (
    <label
      className={cn(
        'group flex cursor-pointer items-center gap-3 rounded border border-border bg-surface p-4 text-sm',
        'transition-colors duration-150',
        'hover:border-border-strong has-[:checked]:border-primary has-[:checked]:bg-primary/[0.06]',
        'has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50',
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        className="peer sr-only"
      />
      {icon && (
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded border border-border bg-surface-2 text-muted transition-colors peer-checked:border-primary/50 peer-checked:text-primary">
          {icon}
        </span>
      )}
      <span className="flex-1 font-medium text-foreground">{children}</span>
      <span
        aria-hidden
        className="grid h-4 w-4 shrink-0 place-items-center rounded-full border border-border-strong transition-colors peer-checked:border-primary peer-checked:bg-primary"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-background opacity-0 transition-opacity peer-checked:opacity-100" />
      </span>
    </label>
  );
}
