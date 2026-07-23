'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { Card } from '@/components/ui/card';
import { ProductThumb } from '@/components/ui/product-thumb';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusHero } from '@/components/ui/status-hero';
import { Link } from '@/i18n/navigation';
import { api, type OrderDto } from '@/lib/api-client';
import { formatClp, formatOrderNumber } from '@/lib/format';
import {
  ORDER_STATUS_FALLBACK_META,
  ORDER_STATUS_META,
} from '@/lib/order-status-meta';
import { paymentMethodMeta } from '@/lib/payment-method-meta';

import { CheckoutForm } from './checkout-form';

export interface CheckoutResultViewProps {
  orderId: string;
}

const PRIMARY_ACTION_CLASS =
  'inline-flex h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground shadow-sm transition-[background-color,transform] duration-200 ease-[var(--ease-spring)] hover:bg-primary-hover active:scale-[0.97]';
const SECONDARY_ACTION_CLASS =
  'inline-flex h-11 items-center justify-center rounded-full border border-border-strong px-6 text-sm font-medium text-foreground transition-colors hover:border-primary hover:text-primary';

/** Resultado del pago: nunca confía en el `status` de la query, siempre vuelve a consultar la orden para mostrar el estado real. */
export function CheckoutResultView({ orderId }: CheckoutResultViewProps) {
  const t = useTranslations('checkoutResult');
  // Sin namespace: resuelve `labelKey` del método de pago tal como lo emite la API.
  const tRoot = useTranslations();
  const locale = useLocale();
  const [order, setOrder] = useState<OrderDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    api
      .getOrder(orderId)
      .then(setOrder)
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) {
    return (
      <div className="flex flex-col items-center gap-4">
        <Skeleton className="h-20 w-20 rounded-full" />
        <Skeleton className="h-6 w-48" />
        <span role="status" className="sr-only">
          {t('loading')}
        </span>
      </div>
    );
  }
  if (!order) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-border-strong px-6 py-16 text-center text-muted">
        {t('notFound')}
      </div>
    );
  }

  if (retrying) {
    return <CheckoutForm retryOrderId={order.id} />;
  }

  const { tone, Icon } =
    ORDER_STATUS_META[order.status] ?? ORDER_STATUS_FALLBACK_META;
  const isFailed = order.status === 'payment_failed';
  const method = order.paymentMethod
    ? paymentMethodMeta(order.paymentMethod)
    : null;

  return (
    <div className="flex flex-col gap-8">
      <StatusHero
        tone={tone}
        icon={<Icon aria-hidden />}
        title={t(`status.${order.status}` as never)}
      >
        <span className="tabular text-3xl font-bold tracking-tight text-foreground">
          {formatClp(order.totalClp, locale)}
        </span>
      </StatusHero>

      {order.items.length > 0 && (
        <Card className="divide-y divide-border overflow-hidden">
          {order.items.map((item) => (
            <div key={item.id} className="flex items-center gap-4 p-4">
              <ProductThumb
                id={item.productId}
                label={item.productName}
                imageUrl={item.imageUrl}
                className="h-12 w-12 shrink-0 rounded-xl"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">
                  {item.productName}
                </p>
                <p className="tabular mt-0.5 text-xs text-muted">
                  {formatClp(item.unitPriceClp, locale)} × {item.quantity}
                </p>
              </div>
              <span className="tabular text-sm font-semibold text-foreground">
                {formatClp(item.unitPriceClp * item.quantity, locale)}
              </span>
            </div>
          ))}
        </Card>
      )}

      <dl className="flex flex-col gap-2.5 px-1 text-sm">
        {method && (
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted">{t('paymentMethod')}</dt>
            <dd className="flex items-center gap-2 font-medium text-foreground">
              <method.Icon className="h-4 w-4 text-muted" aria-hidden />
              <span>{tRoot(method.labelKey as never)}</span>
              {order.cardLast4 && (
                <span className="tabular text-muted">
                  •••• {order.cardLast4}
                </span>
              )}
            </dd>
          </div>
        )}
        {order.orderNumber && (
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted">{t('orderNumber')}</dt>
            <dd className="tabular font-medium text-foreground">
              {formatOrderNumber(order.orderNumber)}
            </dd>
          </div>
        )}
        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted">{t('orderId')}</dt>
          <dd className="tabular truncate font-medium text-foreground">
            {order.id}
          </dd>
        </div>
      </dl>

      <div className="flex flex-col gap-3">
        {isFailed && (
          <button
            type="button"
            onClick={() => setRetrying(true)}
            className={PRIMARY_ACTION_CLASS}
          >
            {t('retry')}
          </button>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Link
            href={{ pathname: '/orders/detail', query: { id: order.id } }}
            className={isFailed ? SECONDARY_ACTION_CLASS : PRIMARY_ACTION_CLASS}
          >
            {t('viewOrder')}
          </Link>
          <Link href="/store" className={SECONDARY_ACTION_CLASS}>
            {t('backToStore')}
          </Link>
        </div>
      </div>
    </div>
  );
}
