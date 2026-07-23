'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';

import { Spinner } from '@/components/ui/spinner';
import { useOrderChannel } from '@/hooks/use-order-channel';
import {
  api,
  type OrderDto,
  type PaymentInitiationDto,
} from '@/lib/api-client';

/** Nombre de la pestaña pre-abierta: reutilizarlo evita abrir una pestaña nueva en cada reintento. */
export const PAYMENT_LAUNCHER_WINDOW_NAME = 'payment-launcher';

export interface PaymentLauncherProps {
  initiation: PaymentInitiationDto;
  orderId: string;
  /** Pestaña pre-abierta en el gesto de click (evita el bloqueador de pop-ups); `null` en cobro directo Oneclick o si el navegador la bloqueó igual. */
  popup: Window | null;
  /** Se invoca cuando la orden queda resuelta: de inmediato para cobro directo, o tras el polling para redirect. */
  onSettled: (order: OrderDto) => void;
}

/**
 * Lanza el PSP en la pestaña pre-abierta y espera el evento `order.settled` por
 * WebSocket para refrescar la orden. El cobro directo Oneclick (`kind: 'none'`)
 * no abre nada: resuelve de inmediato con un `getOrder`.
 */
export function PaymentLauncher({
  initiation,
  orderId,
  popup,
  onSettled,
}: PaymentLauncherProps) {
  const t = useTranslations('checkout');
  const formRef = useRef<HTMLFormElement>(null);

  useOrderChannel(initiation.kind === 'none' ? null : orderId, () => {
    api.getOrder(orderId).then(onSettled);
  });

  useEffect(() => {
    if (initiation.kind === 'none') {
      api.getOrder(orderId).then(onSettled);
      return;
    }

    if (popup) {
      if (initiation.kind === 'url') {
        popup.location.href = initiation.url;
      } else {
        formRef.current?.submit();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo debe arrancar una vez al montar
  }, []);

  if (initiation.kind === 'none') {
    return null;
  }

  function openManually() {
    if (initiation.kind === 'form_post') {
      formRef.current?.submit();
    } else if (initiation.kind === 'url') {
      window.open(initiation.url, PAYMENT_LAUNCHER_WINDOW_NAME);
    }
  }

  return (
    <div className="flex flex-col items-center gap-4 py-12 text-center">
      <span className="text-primary">
        <Spinner className="h-7 w-7" />
      </span>
      <p role="status" className="text-muted">
        {popup ? t('waitingConfirmation') : t('popupBlocked')}
      </p>
      {initiation.kind === 'form_post' && (
        <form
          ref={formRef}
          method="POST"
          action={initiation.url}
          target={PAYMENT_LAUNCHER_WINDOW_NAME}
          className="hidden"
        >
          {Object.entries(initiation.fields).map(([key, value]) => (
            <input key={key} type="hidden" name={key} value={value} />
          ))}
        </form>
      )}
      {!popup && (
        <button
          type="button"
          onClick={openManually}
          className="text-sm font-medium text-primary hover:underline"
        >
          {t('openManually')}
        </button>
      )}
    </div>
  );
}
