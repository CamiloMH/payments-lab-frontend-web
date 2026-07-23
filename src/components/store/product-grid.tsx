'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useCartContext } from '@/components/cart/cart-provider';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { useStockChannel } from '@/hooks/use-stock-channel';
import type { ProductDto } from '@/lib/api-client';
import { api } from '@/lib/api-client';

import { ProductCard } from './product-card';

const GRID_CLASSES =
  'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';

/** Tamaño de página del catálogo (coincide con el default del backend). */
const PRODUCTS_PAGE_SIZE = 12;

/** Catálogo con stock en vivo: carga cada página client-side y se mantiene sincronizado por WebSocket. */
export function ProductGrid() {
  const t = useTranslations('store');
  const cart = useCartContext();
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [initialProducts, setInitialProducts] = useState<ProductDto[]>([]);
  const [loading, setLoading] = useState(true);
  const gridRef = useRef<HTMLDivElement>(null);
  // Recarga la página ACTUAL; la usa el canal de stock al reconectar el socket.
  const refetch = useCallback(
    () =>
      api.listProducts(page, PRODUCTS_PAGE_SIZE).then((result) => result.items),
    [page],
  );
  const products = useStockChannel(initialProducts, refetch);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .listProducts(page, PRODUCTS_PAGE_SIZE)
      .then((result) => {
        if (cancelled) return;
        setInitialProducts(result.items);
        setTotalPages(result.totalPages);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page]);

  function handlePageChange(next: number) {
    setPage(next);
    gridRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }

  async function handleAddToCart(productId: string) {
    setAddingId(productId);
    setError(null);
    try {
      await cart.add(productId, 1);
      cart.open();
    } catch {
      setError(t('addToCartError'));
    } finally {
      setAddingId(null);
    }
  }

  if (loading) {
    return (
      <>
        <span role="status" className="sr-only">
          {t('loading')}
        </span>
        <div className={GRID_CLASSES}>
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="flex flex-col overflow-hidden rounded-3xl border border-border bg-surface"
            >
              <Skeleton className="aspect-square w-full rounded-none" />
              <div className="flex flex-col gap-2.5 p-4">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="mt-2 h-10 w-full rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-border-strong px-6 py-20 text-center">
        <p className="text-muted">{t('empty')}</p>
      </div>
    );
  }

  const quantityByProductId = new Map(
    cart.items.map((item) => [item.productId, item.quantity]),
  );

  return (
    <div ref={gridRef}>
      {error && (
        <p
          role="status"
          className="mb-5 inline-flex items-center gap-2 rounded-full bg-danger/10 px-3.5 py-1.5 text-sm font-medium text-danger"
        >
          {error}
        </p>
      )}
      <div className={`stagger ${GRID_CLASSES}`}>
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onAddToCart={handleAddToCart}
            addingToCart={addingId === product.id}
            quantityInCart={quantityByProductId.get(product.id) ?? 0}
          />
        ))}
      </div>
      <div className="mt-8">
        <Pagination
          page={page}
          totalPages={totalPages}
          onPageChange={handlePageChange}
        />
      </div>
    </div>
  );
}
