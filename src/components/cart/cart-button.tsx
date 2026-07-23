'use client';

import { ShoppingCart } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useCartContext } from './cart-provider';

/** Ícono de carrito con badge de cantidad; reemplaza el link de texto "Carrito" en la navbar. */
export function CartButton() {
  const t = useTranslations('cart');
  const { count, toggle } = useCartContext();

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={t('openCart', { count })}
      className="relative grid h-9 w-9 place-items-center rounded text-foreground transition-colors hover:bg-surface-2"
    >
      <ShoppingCart className="h-5 w-5" aria-hidden />
      {count > 0 && (
        <span className="tabular absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </button>
  );
}
