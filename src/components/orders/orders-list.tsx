'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from '@/i18n/navigation';
import { api, type OrderDto } from '@/lib/api-client';
import { formatClp } from '@/lib/format';
import {
  ORDER_STATUS_FALLBACK_META,
  ORDER_STATUS_META,
} from '@/lib/order-status-meta';
import { paymentMethodMeta } from '@/lib/payment-method-meta';

/** Tamaño de página del listado de órdenes. */
const ORDERS_PAGE_SIZE = 8;

/** Lista de órdenes de la sesión, más recientes primero (ya vienen ordenadas por la API). */
export function OrdersList() {
  const t = useTranslations('orders');
  const tStatus = useTranslations('orders.status');
  // Sin namespace: resuelve `labelKey` del método de pago tal como lo emite la API.
  const tRoot = useTranslations();
  const locale = useLocale();
  const [orders, setOrders] = useState<OrderDto[] | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .listOrders(page, ORDERS_PAGE_SIZE)
      .then((result) => {
        if (cancelled) return;
        setOrders(result.items);
        setTotalPages(result.totalPages);
      })
      .catch(() => {
        if (!cancelled) setOrders([]);
      });
    return () => {
      cancelled = true;
    };
  }, [page]);

  function handlePageChange(next: number) {
    setPage(next);
    listRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }

  if (orders === null) {
    return (
      <>
        <span role="status" className="sr-only">
          {t('loading')}
        </span>
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-16 w-full rounded-2xl" />
          ))}
        </div>
      </>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border-strong px-6 py-20 text-center">
        <p className="text-muted">{t('empty')}</p>
        <Link
          href="/store"
          className="text-sm font-medium text-primary hover:underline"
        >
          {t('emptyCta')}
        </Link>
      </div>
    );
  }

  return (
    <div ref={listRef}>
      <ul className="stagger flex flex-col gap-3">
        {orders.map((order) => {
          const { tone } =
            ORDER_STATUS_META[order.status] ?? ORDER_STATUS_FALLBACK_META;
          const method = order.paymentMethod
            ? paymentMethodMeta(order.paymentMethod)
            : null;
          return (
            <li key={order.id}>
              <Link
                href={{ pathname: '/orders/detail', query: { id: order.id } }}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-border-strong"
              >
                <div className="flex items-center gap-3">
                  <Badge tone={tone}>{tStatus(order.status as never)}</Badge>
                  <span className="text-sm text-muted">
                    {new Date(order.createdAt).toLocaleDateString(locale)}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  {method && (
                    <span className="flex items-center gap-1.5 text-sm text-muted">
                      <method.Icon className="h-4 w-4" aria-hidden />
                      <span className="hidden sm:inline">
                        {tRoot(method.labelKey as never)}
                      </span>
                      {order.cardLast4 && (
                        <span className="tabular">•••• {order.cardLast4}</span>
                      )}
                    </span>
                  )}
                  <span className="text-sm text-muted">
                    {t('itemCount', { count: order.items.length })}
                  </span>
                  <span className="tabular font-bold text-foreground">
                    {formatClp(order.totalClp, locale)}
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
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
