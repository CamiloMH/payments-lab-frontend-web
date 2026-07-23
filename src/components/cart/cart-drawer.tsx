'use client';

import { Minus, Plus, Trash2, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';

import { Card } from '@/components/ui/card';
import { ProductThumb } from '@/components/ui/product-thumb';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from '@/i18n/navigation';
import { formatClp } from '@/lib/format';

import { useCartContext } from './cart-provider';

/**
 * Sidebar del carrito: overlay + panel deslizante desde la derecha. Cierra
 * con ESC, click en el overlay, o cualquiera de sus acciones (mantener la
 * navegación dentro del drawer evita perder el contexto de la tienda).
 */
export function CartDrawer() {
  const t = useTranslations('cart');
  const locale = useLocale();
  const { items, count, totalClp, loading, isOpen, close, setQty, remove } =
    useCartContext();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') close();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, close]);

  useEffect(() => {
    if (isOpen) panelRef.current?.focus();
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60]">
      <div
        data-testid="cart-drawer-overlay"
        aria-hidden
        className="absolute inset-0 bg-black/60"
        onClick={close}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={t('title')}
        tabIndex={-1}
        className="animate-slide-in-right absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-border bg-surface focus:outline-none"
      >
        <div className="flex items-center justify-between border-b border-border p-5">
          <h2 className="text-lg font-bold text-foreground">
            {t('title')}
            {count > 0 && (
              <span className="tabular ml-2 text-sm font-normal text-muted">
                ({count})
              </span>
            )}
          </h2>
          <button
            type="button"
            aria-label={t('close')}
            onClick={close}
            className="grid h-9 w-9 place-items-center rounded text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex flex-col gap-4">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="flex items-center gap-4">
                  <Skeleton className="h-14 w-14 rounded-2xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center text-muted">
              <p>{t('empty')}</p>
              <Link
                href="/store"
                onClick={close}
                className="text-sm font-medium text-primary hover:underline"
              >
                {t('emptyCta')}
              </Link>
            </div>
          ) : (
            <Card className="divide-y divide-border overflow-hidden">
              {items.map((item) => {
                // Tope de cantidad: no permitir superar el stock disponible del producto.
                const available =
                  item.product?.available ?? Number.POSITIVE_INFINITY;
                const atMax = item.quantity >= available;
                return (
                  <div key={item.id} className="flex items-center gap-3 p-4">
                    <ProductThumb
                      id={item.productId}
                      label={item.product?.name}
                      imageUrl={item.product?.imageUrl}
                      className="h-14 w-14 shrink-0 rounded-2xl"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-foreground">
                        {item.product?.name ?? item.productId}
                      </p>
                      <p className="tabular mt-0.5 text-sm text-muted">
                        {formatClp(item.product?.priceClp ?? 0, locale)}
                      </p>
                    </div>
                    <div className="flex items-center rounded-full border border-border bg-surface-2 p-1">
                      <button
                        type="button"
                        aria-label={t('decrease')}
                        onClick={() =>
                          setQty(item.productId, item.quantity - 1)
                        }
                        className="grid h-7 w-7 place-items-center rounded-full text-muted transition-colors hover:bg-surface hover:text-foreground"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                      <span className="tabular w-6 text-center text-sm font-semibold text-foreground">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={t('increase')}
                        onClick={() =>
                          setQty(item.productId, item.quantity + 1)
                        }
                        disabled={atMax}
                        className="grid h-7 w-7 place-items-center rounded-full text-muted transition-colors hover:bg-surface hover:text-foreground disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-muted"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                    <button
                      type="button"
                      aria-label={t('remove')}
                      onClick={() => remove(item.productId)}
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-danger/10 hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                );
              })}
            </Card>
          )}
        </div>

        {!loading && items.length > 0 && (
          <div className="border-t border-border p-5">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-muted">{t('total')}</span>
              <span className="tabular text-xl font-bold text-foreground">
                {formatClp(totalClp, locale)}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              <Link
                href="/checkout"
                onClick={close}
                className="inline-flex h-12 w-full items-center justify-center rounded bg-primary text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-150 hover:brightness-90 active:scale-[0.98]"
              >
                {t('goToCheckout')}
              </Link>
              <button
                type="button"
                onClick={close}
                className="inline-flex h-11 w-full items-center justify-center rounded border-2 border-border-strong text-sm font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                {t('continueShopping')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
