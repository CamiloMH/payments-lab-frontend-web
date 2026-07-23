import { useTranslations } from 'next-intl';

import { cn } from '@/lib/cn';

/** Marcador de elipsis en la ventana de páginas; no es una página navegable. */
export const PAGINATION_ELLIPSIS = 'ellipsis' as const;

/** Un slot de la barra: o un número de página navegable, o una elipsis de colapso. */
export type PageToken = number | typeof PAGINATION_ELLIPSIS;

/**
 * Cantidad de siblings a cada lado de la página actual. Con 1, la ventana
 * expandida ocupa como máximo 7 slots (primera, elipsis, 3 centrales, elipsis, última).
 */
const SIBLING_COUNT = 1;

/** Rango inclusivo [start, end] como arreglo de enteros. */
function range(start: number, end: number): number[] {
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

/**
 * Calcula los slots de la barra de paginación colapsando con elipsis cuando hay
 * muchas páginas. Función pura y testeable: siempre muestra la primera y la
 * última página más una ventana alrededor de la actual, con un máximo de ~7 slots.
 *
 * @param page Página actual (1-indexada).
 * @param totalPages Total de páginas disponibles.
 * @returns Secuencia de tokens (números y `PAGINATION_ELLIPSIS`) a renderizar.
 */
export function buildPageWindow(page: number, totalPages: number): PageToken[] {
  // Con sibling=1 caben todas sin elipsis hasta 7 páginas.
  const totalSlots = SIBLING_COUNT * 2 + 5;
  if (totalPages <= totalSlots) {
    return range(1, totalPages);
  }

  const leftSibling = Math.max(page - SIBLING_COUNT, 1);
  const rightSibling = Math.min(page + SIBLING_COUNT, totalPages);
  const showLeftEllipsis = leftSibling > 2;
  const showRightEllipsis = rightSibling < totalPages - 1;
  const edgeItemCount = 3 + 2 * SIBLING_COUNT;

  if (!showLeftEllipsis && showRightEllipsis) {
    return [...range(1, edgeItemCount), PAGINATION_ELLIPSIS, totalPages];
  }
  if (showLeftEllipsis && !showRightEllipsis) {
    return [
      1,
      PAGINATION_ELLIPSIS,
      ...range(totalPages - edgeItemCount + 1, totalPages),
    ];
  }
  return [
    1,
    PAGINATION_ELLIPSIS,
    ...range(leftSibling, rightSibling),
    PAGINATION_ELLIPSIS,
    totalPages,
  ];
}

export interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

const CONTROL_CLASSES =
  'inline-flex min-h-[44px] min-w-[44px] select-none items-center justify-center rounded px-3 text-sm font-medium ' +
  'transition-[background-color,border-color,color] duration-150 active:scale-[0.97] ' +
  'disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100';

/**
 * Control de páginas numeradas con botones Anterior/Siguiente. Se oculta por
 * completo (retorna `null`) cuando hay una sola página o menos, ya que no aporta
 * navegación. La página activa se marca con `aria-current="page"`.
 */
export function Pagination({
  page,
  totalPages,
  onPageChange,
}: PaginationProps) {
  const t = useTranslations('pagination');

  if (totalPages <= 1) {
    return null;
  }

  const tokens = buildPageWindow(page, totalPages);
  const isFirst = page <= 1;
  const isLast = page >= totalPages;

  return (
    <nav
      aria-label={t('label')}
      className="flex items-center justify-center gap-1.5"
    >
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={isFirst}
        className={cn(
          CONTROL_CLASSES,
          'border border-border bg-surface text-foreground hover:border-border-strong',
        )}
      >
        {t('previous')}
      </button>

      <ul className="flex items-center gap-1.5">
        {tokens.map((token, index) => {
          if (token === PAGINATION_ELLIPSIS) {
            return (
              <li
                key={`ellipsis-${index}`}
                aria-hidden
                className="px-1 text-muted"
              >
                …
              </li>
            );
          }
          const isActive = token === page;
          return (
            <li key={token}>
              <button
                type="button"
                onClick={() => onPageChange(token)}
                aria-current={isActive ? 'page' : undefined}
                aria-label={t('goToPage', { page: token })}
                className={cn(
                  CONTROL_CLASSES,
                  'border',
                  isActive
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-surface text-foreground hover:border-border-strong',
                )}
              >
                {token}
              </button>
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={isLast}
        className={cn(
          CONTROL_CLASSES,
          'border border-border bg-surface text-foreground hover:border-border-strong',
        )}
      >
        {t('next')}
      </button>
    </nav>
  );
}
