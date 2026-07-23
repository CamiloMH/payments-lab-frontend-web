'use client';

import { ArrowLeft } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';

import { CheckoutForm } from '@/components/checkout/checkout-form';
import { OrderTimeline } from '@/components/orders/order-timeline';
import { PaymentTraceLog } from '@/components/orders/payment-trace-log';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ProductThumb } from '@/components/ui/product-thumb';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusHero } from '@/components/ui/status-hero';
import { Link } from '@/i18n/navigation';
import {
  api,
  ApiError,
  type OrderDto,
  type OrderEventDto,
  type PaymentTraceDto,
} from '@/lib/api-client';
import { formatClp, formatOrderNumber } from '@/lib/format';
import {
  ORDER_STATUS_FALLBACK_META,
  ORDER_STATUS_META,
} from '@/lib/order-status-meta';
import { paymentMethodMeta } from '@/lib/payment-method-meta';

type PendingAction = 'refund' | 'cancel' | null;

function OrderDetailContent() {
  const t = useTranslations('orders');
  const tStatus = useTranslations('checkoutResult');
  // Sin namespace: resuelve `labelKey` del método de pago tal como lo emite la API.
  const tRoot = useTranslations();
  const locale = useLocale();
  const searchParams = useSearchParams();
  const id = searchParams.get('id');

  const [order, setOrder] = useState<OrderDto | null>(null);
  const [events, setEvents] = useState<OrderEventDto[]>([]);
  const [traces, setTraces] = useState<PaymentTraceDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  function load() {
    if (!id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    Promise.all([
      api.getOrder(id),
      api.getOrderTimeline(id),
      api.getOrderTraces(id),
    ])
      .then(([orderData, timelineData, tracesData]) => {
        setOrder(orderData);
        setEvents(timelineData);
        setTraces(tracesData);
      })
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }

  useEffect(load, [id]);

  async function handleRefund() {
    if (!id) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await api.refundOrder(id);
      setActionMessage(t('refundSuccess'));
      setPendingAction(null);
      load();
    } catch (cause) {
      setActionError(
        cause instanceof ApiError ? cause.message : t('refundError'),
      );
    } finally {
      setActionBusy(false);
    }
  }

  async function handleCancel() {
    if (!id) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await api.cancelOrder(id);
      setActionMessage(t('cancelSuccess'));
      setPendingAction(null);
      load();
    } catch (cause) {
      setActionError(
        cause instanceof ApiError ? cause.message : t('cancelError'),
      );
    } finally {
      setActionBusy(false);
    }
  }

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

  return (
    <div className="flex flex-col gap-10">
      <StatusHero
        tone={tone}
        icon={<Icon aria-hidden />}
        title={tStatus(`status.${order.status}` as never)}
        description={
          order.orderNumber ? (
            <>
              {t('orderNumber')}{' '}
              <span className="tabular font-medium text-foreground">
                {formatOrderNumber(order.orderNumber)}
              </span>
            </>
          ) : undefined
        }
      />

      <Card className="divide-y divide-border overflow-hidden">
        {order.items.map((item) => (
          <div key={item.id} className="flex items-center gap-4 p-4">
            <ProductThumb
              id={item.productId}
              label={item.productName}
              imageUrl={item.imageUrl}
              className="h-14 w-14 shrink-0 rounded-2xl"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-foreground">
                {item.productName}
              </p>
              <p className="tabular mt-0.5 text-sm text-muted">
                {formatClp(item.unitPriceClp, locale)} × {item.quantity}
              </p>
            </div>
            <span className="tabular font-semibold text-foreground">
              {formatClp(item.unitPriceClp * item.quantity, locale)}
            </span>
          </div>
        ))}
      </Card>

      {order.paymentMethod &&
        (() => {
          const { Icon, labelKey } = paymentMethodMeta(order.paymentMethod);
          return (
            <div className="flex items-center justify-between gap-4 px-1 text-sm">
              <span className="text-muted">{t('paymentMethod')}</span>
              <span className="flex items-center gap-2 font-medium text-foreground">
                <Icon className="h-4 w-4 text-muted" aria-hidden />
                <span>{tRoot(labelKey as never)}</span>
                {order.cardLast4 && (
                  <span className="tabular text-muted">
                    •••• {order.cardLast4}
                  </span>
                )}
              </span>
            </div>
          );
        })()}

      <div className="flex items-center justify-between px-1">
        <span className="text-muted">{t('total')}</span>
        <span className="tabular text-2xl font-bold text-foreground">
          {formatClp(order.totalClp, locale)}
        </span>
      </div>

      {actionMessage && (
        <p
          role="status"
          className="rounded-xl bg-success/10 px-3.5 py-2.5 text-sm font-medium text-success"
        >
          {actionMessage}
        </p>
      )}
      {actionError && (
        <p
          role="alert"
          className="rounded-xl bg-danger/10 px-3.5 py-2.5 text-sm font-medium text-danger"
        >
          {actionError}
        </p>
      )}

      {pendingAction === 'refund' && (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface-2 p-4">
          <p className="text-sm text-foreground">{t('refundConfirm')}</p>
          <div className="flex gap-3">
            <Button
              variant="danger"
              size="sm"
              disabled={actionBusy}
              onClick={handleRefund}
            >
              {t('refundConfirmYes')}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={actionBusy}
              onClick={() => setPendingAction(null)}
            >
              {t('refundConfirmNo')}
            </Button>
          </div>
        </div>
      )}

      {pendingAction === 'cancel' && (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface-2 p-4">
          <p className="text-sm text-foreground">{t('cancelConfirm')}</p>
          <div className="flex gap-3">
            <Button
              variant="danger"
              size="sm"
              disabled={actionBusy}
              onClick={handleCancel}
            >
              {t('cancelConfirmYes')}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={actionBusy}
              onClick={() => setPendingAction(null)}
            >
              {t('cancelConfirmNo')}
            </Button>
          </div>
        </div>
      )}

      {!pendingAction && (
        <div className="flex flex-wrap gap-3">
          {order.status === 'paid' && (
            <Button onClick={() => setPendingAction('refund')}>
              {t('refund')}
            </Button>
          )}
          {(order.status === 'pending_payment' ||
            order.status === 'payment_failed') && (
            <Button
              variant="secondary"
              onClick={() => setPendingAction('cancel')}
            >
              {t('cancel')}
            </Button>
          )}
          {order.status === 'payment_failed' && (
            <Button variant="secondary" onClick={() => setRetrying(true)}>
              {t('retry')}
            </Button>
          )}
        </div>
      )}

      <div>
        <h2 className="mb-4 text-lg font-semibold text-foreground">
          {t('timelineTitle')}
        </h2>
        <OrderTimeline events={events} />
      </div>

      <div>
        <h2 className="mb-4 text-lg font-semibold text-foreground">
          {t('traceTitle')}
        </h2>
        <PaymentTraceLog traces={traces} />
      </div>
    </div>
  );
}

export default function OrderDetailPage() {
  const t = useTranslations('orders');

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <Link
        href="/orders"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {t('backToList')}
      </Link>
      {/* useSearchParams exige un boundary; si no, Next fuerza CSR completo en el export estático. */}
      <Suspense fallback={null}>
        <OrderDetailContent />
      </Suspense>
    </main>
  );
}
