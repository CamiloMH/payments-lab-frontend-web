'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { useCartContext } from '@/components/cart/cart-provider';
import { Button } from '@/components/ui/button';
import { SegmentedOption } from '@/components/ui/segmented-option';
import { Spinner } from '@/components/ui/spinner';
import { Link, useRouter } from '@/i18n/navigation';
import {
  api,
  ApiError,
  type CheckoutResponseDto,
  type InscribedCardDto,
  type OrderDto,
  type PaymentInitiationDto,
  type PaymentMethodDto,
} from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { HowToTestAnchor } from '@/lib/how-to-test-anchors';
import { paymentMethodMeta } from '@/lib/payment-method-meta';
import { PaymentProviderId } from '@/lib/payment-provider';

import { ENROLL_LAUNCHER_WINDOW_NAME, EnrollLauncher } from './enroll-launcher';
import {
  PAYMENT_LAUNCHER_WINDOW_NAME,
  PaymentLauncher,
} from './payment-launcher';

export interface CheckoutFormProps {
  /** Si se provee, reintenta el pago de esta orden (`PaymentFailed`) en vez de iniciar un checkout nuevo. */
  retryOrderId?: string;
}

/** Orden de presentación de los métodos: Oneclick primero (destacado), Mercado Pago último (diferido). */
const METHOD_ORDER: Record<string, number> = {
  [PaymentProviderId.Oneclick]: 0,
  [PaymentProviderId.Webpay]: 1,
  [PaymentProviderId.Stripe]: 2,
  [PaymentProviderId.MercadoPago]: 3,
};

function orderMethods(methods: PaymentMethodDto[]): PaymentMethodDto[] {
  return [...methods].sort(
    (a, b) => (METHOD_ORDER[a.id] ?? 99) - (METHOD_ORDER[b.id] ?? 99),
  );
}

/** Selector de método de pago + disparo del checkout; delega el lanzamiento del PSP a `PaymentLauncher`. */
export function CheckoutForm({ retryOrderId }: CheckoutFormProps) {
  const t = useTranslations('checkout');
  // Sin namespace: resuelve `labelKey` tal como lo manda la API (ej. "paymentMethods.webpay").
  const tRoot = useTranslations();
  const router = useRouter();
  const { refresh: refreshCart } = useCartContext();
  const [methods, setMethods] = useState<PaymentMethodDto[]>([]);
  const [cards, setCards] = useState<InscribedCardDto[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [result, setResult] = useState<CheckoutResponseDto | null>(null);
  const [enrollInitiation, setEnrollInitiation] =
    useState<PaymentInitiationDto | null>(null);
  const [enrollPopup, setEnrollPopup] = useState<Window | null>(null);
  const [knownCardIds, setKnownCardIds] = useState<string[]>([]);
  const [popup, setPopup] = useState<Window | null>(null);

  useEffect(() => {
    api.listPaymentMethods().then((list) => {
      setMethods(list);
      const ordered = orderMethods(list);
      const defaultMethod =
        ordered.find((method) => method.id !== PaymentProviderId.MercadoPago) ??
        ordered[0];
      setSelectedProvider(defaultMethod?.id ?? null);
    });
    api
      .listCards()
      .then(setCards)
      .catch(() => {});
  }, []);

  const orderedMethods = orderMethods(methods);
  const selectedMethod = methods.find(
    (method) => method.id === selectedProvider,
  );
  const isWebpay = selectedProvider === PaymentProviderId.Webpay;
  const isStripe = selectedProvider === PaymentProviderId.Stripe;
  const isOneclick = selectedMethod?.requiresInscribedCard ?? false;

  async function handleSubmit() {
    if (!selectedProvider) return;
    setError(null);
    setSubmitting(true);

    // Se abre ANTES del `await`, dentro del mismo gesto de click, para que el
    // navegador no la trate como un pop-up no solicitado.
    const launcherPopup = isOneclick
      ? null
      : window.open('about:blank', PAYMENT_LAUNCHER_WINDOW_NAME);

    try {
      const response = retryOrderId
        ? await api.retryOrder(
            retryOrderId,
            selectedProvider,
            selectedCardId ?? undefined,
          )
        : await api.checkout(selectedProvider, selectedCardId ?? undefined);
      setResult(response);
      setPopup(launcherPopup);
    } catch (cause) {
      launcherPopup?.close();
      setError(cause instanceof ApiError ? cause.message : t('genericError'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEnroll() {
    setEnrolling(true);
    setError(null);

    // Se abre ANTES del `await`, dentro del gesto de click, para esquivar el bloqueador de pop-ups.
    const enrollWindow = window.open(
      'about:blank',
      ENROLL_LAUNCHER_WINDOW_NAME,
    );

    try {
      const initiation = await api.enrollCard();
      setKnownCardIds(cards.map((card) => card.id));
      setEnrollInitiation(initiation);
      setEnrollPopup(enrollWindow);
    } catch (cause) {
      enrollWindow?.close();
      setError(cause instanceof ApiError ? cause.message : t('enrollError'));
    } finally {
      setEnrolling(false);
    }
  }

  function handleEnrolled(freshCards: InscribedCardDto[]) {
    setCards(freshCards);
    const newCard = freshCards.find((card) => !knownCardIds.includes(card.id));
    if (newCard) {
      setSelectedCardId(newCard.id);
    }
    setEnrollInitiation(null);
    setEnrollPopup(null);
  }

  function handleSettled(order: OrderDto) {
    // El checkout ya consumió el carrito en el backend; refrescamos el estado
    // global para que la badge y el drawer reflejen el carrito vacío.
    void refreshCart();
    router.push(`/checkout/result?orderId=${order.id}&status=${order.status}`);
  }

  if (result) {
    return (
      <PaymentLauncher
        initiation={result.initiation}
        orderId={result.order.id}
        popup={popup}
        onSettled={handleSettled}
      />
    );
  }

  if (enrollInitiation) {
    return (
      <EnrollLauncher
        initiation={enrollInitiation}
        popup={enrollPopup}
        knownCardIds={knownCardIds}
        onEnrolled={handleEnrolled}
        onCancel={() => {
          setEnrollInitiation(null);
          setEnrollPopup(null);
        }}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-semibold text-foreground">
          {t('choosePaymentMethod')}
        </legend>
        <div className="flex flex-col gap-2.5">
          {orderedMethods.map((method) => {
            const { Icon } = paymentMethodMeta(method.id);
            const label = tRoot(method.labelKey as Parameters<typeof tRoot>[0]);

            // Oneclick es el único método con card propia: agrupa selección, tarjetas guardadas y alta de tarjeta nueva.
            if (method.id === PaymentProviderId.Oneclick) {
              const selected = selectedProvider === method.id;
              return (
                <div
                  key={method.id}
                  className={cn(
                    'rounded-lg border-2 bg-surface p-4 transition-colors',
                    selected ? 'border-primary' : 'border-border',
                  )}
                >
                  <label className="flex cursor-pointer items-center gap-3">
                    <input
                      type="radio"
                      name="provider"
                      value={method.id}
                      checked={selected}
                      onChange={() => setSelectedProvider(method.id)}
                      className="peer sr-only"
                    />
                    {Icon && (
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded border border-border bg-surface-2 text-muted transition-colors peer-checked:border-primary/50 peer-checked:text-primary">
                        <Icon className="h-[18px] w-[18px]" aria-hidden />
                      </span>
                    )}
                    <span className="flex-1 text-sm font-medium text-foreground">
                      {label}
                    </span>
                    <span
                      aria-hidden
                      className="grid h-4 w-4 shrink-0 place-items-center rounded-full border border-border-strong transition-colors peer-checked:border-primary peer-checked:bg-primary"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-background opacity-0 transition-opacity peer-checked:opacity-100" />
                    </span>
                  </label>

                  {selected && (
                    <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4">
                      {cards.length === 0 ? (
                        <p className="rounded-xl bg-surface-2 px-3.5 py-2.5 text-sm text-muted">
                          {t('noCards')}
                        </p>
                      ) : (
                        <div className="flex flex-col gap-2.5">
                          {cards.map((card) => (
                            <SegmentedOption
                              key={card.id}
                              name="card"
                              value={card.id}
                              checked={selectedCardId === card.id}
                              onChange={() => setSelectedCardId(card.id)}
                            >
                              {card.cardType} •••• {card.cardLast4}
                            </SegmentedOption>
                          ))}
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-4">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={handleEnroll}
                          disabled={enrolling}
                        >
                          {enrolling && <Spinner />}
                          {enrolling ? t('enrolling') : t('addCard')}
                        </Button>
                        <Link
                          href={`/how-to-test#${HowToTestAnchor.Transbank}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-medium text-primary hover:underline"
                        >
                          {t('viewAvailableCards')}
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              );
            }

            const comingSoon = method.id === PaymentProviderId.MercadoPago;
            return (
              <SegmentedOption
                key={method.id}
                name="provider"
                value={method.id}
                checked={selectedProvider === method.id}
                onChange={() => setSelectedProvider(method.id)}
                disabled={comingSoon}
                icon={
                  Icon ? (
                    <Icon className="h-[18px] w-[18px]" aria-hidden />
                  ) : undefined
                }
              >
                {comingSoon ? `${label} (${t('comingSoon')})` : label}
              </SegmentedOption>
            );
          })}
        </div>
      </fieldset>

      {(isWebpay || isStripe) && (
        <Link
          href={`/how-to-test#${isWebpay ? HowToTestAnchor.Transbank : HowToTestAnchor.Stripe}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-medium text-primary hover:underline"
        >
          {t('viewAvailableCards')}
        </Link>
      )}

      {error && (
        <p className="rounded-xl bg-danger/10 px-3.5 py-2.5 text-sm font-medium text-danger">
          {error}
        </p>
      )}

      <Button
        onClick={handleSubmit}
        disabled={
          submitting || !selectedProvider || (isOneclick && !selectedCardId)
        }
        className="w-full"
      >
        {submitting && <Spinner />}
        {submitting
          ? t('processing')
          : isWebpay
            ? t('startWebpay')
            : isOneclick
              ? t('payWithOneclick')
              : t('pay')}
      </Button>
    </div>
  );
}
