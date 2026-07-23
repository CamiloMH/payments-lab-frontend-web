'use client';

import { Check, Copy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/cn';

/** Tiempo que el estado «Copiado» permanece visible antes de volver a «Copiar». */
const COPIED_RESET_MS = 2000;

export interface CopyableValueProps {
  /** Texto a mostrar y copiar al portapapeles (ej. un número de tarjeta de prueba). */
  value: string;
  className?: string;
}

/**
 * Muestra un valor monoespaciado junto a un botón para copiarlo al portapapeles,
 * con feedback «Copiado» temporal. Pensado para datos que el usuario debe pegar
 * en formularios de PSP (números de tarjeta de prueba, RUT, etc.). Si el
 * portapapeles no está disponible (contexto no seguro) no rompe la vista.
 */
export function CopyableValue({ value, className }: CopyableValueProps) {
  const t = useTranslations('common');
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    },
    [],
  );

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
      timeoutRef.current = window.setTimeout(
        () => setCopied(false),
        COPIED_RESET_MS,
      );
    } catch {
      // Portapapeles no disponible: dejamos el valor visible para copiarlo a mano.
    }
  }

  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <span className="font-mono text-foreground">{value}</span>
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? t('copied') : t('copy')}
        className={cn(
          'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium transition-colors',
          copied ? 'text-success' : 'text-muted hover:text-primary',
        )}
      >
        {copied ? (
          <Check className="h-3.5 w-3.5" aria-hidden />
        ) : (
          <Copy className="h-3.5 w-3.5" aria-hidden />
        )}
        <span>{copied ? t('copied') : t('copy')}</span>
      </button>
    </span>
  );
}
