'use client';

import { Check, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useEnrollmentChannel } from '@/hooks/use-enrollment-channel';
import {
  api,
  type InscribedCardDto,
  type PaymentInitiationDto,
} from '@/lib/api-client';
import { cn } from '@/lib/cn';
import {
  OneclickEnrollStatus,
  isOneclickEnrollReturnMessage,
} from '@/lib/oneclick-enroll';

/** Nombre de la pestaña de inscripción; reutilizarlo evita abrir varias pestañas en reintentos. */
export const ENROLL_LAUNCHER_WINDOW_NAME = 'oneclick-enroll';

/** Tiempo que el resultado (éxito/error) permanece visible antes de volver solo al checkout. */
const RESULT_AUTO_RETURN_MS = 5000;

type EnrollResult = 'success' | 'error';

export interface EnrollLauncherProps {
  initiation: PaymentInitiationDto;
  /** Pestaña abierta ANTES del `await` (dentro del gesto de click) para esquivar el bloqueador de pop-ups. */
  popup: Window | null;
  /** Ids de las tarjetas que ya existían antes de inscribir, para detectar la nueva. */
  knownCardIds: string[];
  /** Se invoca con la lista fresca cuando aparece una tarjeta nueva (inscripción completada). */
  onEnrolled: (cards: InscribedCardDto[]) => void;
  /** Se invoca al cancelar la espera (volver al checkout sin inscribir). */
  onCancel: () => void;
}

/**
 * Lanza la inscripción Oneclick en la pestaña `popup` y espera el resultado
 * (evento `card.enrolled` por WebSocket o el `postMessage` del retorno). Cuando
 * termina muestra un estado de éxito/error unos segundos para que el usuario lo
 * vea, y luego vuelve solo al checkout (o antes, con el botón). La pestaña del
 * checkout nunca navega, así que funciona aunque el retorno del PSP caiga en otra ruta.
 */
export function EnrollLauncher({
  initiation,
  popup,
  onEnrolled,
  onCancel,
}: EnrollLauncherProps) {
  const t = useTranslations('checkout');
  const formRef = useRef<HTMLFormElement>(null);
  // `settled` evita que el push WS, el postMessage del popup y el polling de
  // cierre disparen dos veces. Los callbacks van por ref para que los listeners,
  // montados una sola vez, siempre invoquen la última versión.
  const settledRef = useRef(false);
  const finishedRef = useRef(false);
  const onEnrolledRef = useRef(onEnrolled);
  onEnrolledRef.current = onEnrolled;
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  const [result, setResult] = useState<EnrollResult | null>(null);
  // Segundos que faltan para el retorno automático; se muestran al usuario.
  const [secondsLeft, setSecondsLeft] = useState(RESULT_AUTO_RETURN_MS / 1000);
  // Tarjetas frescas tras una inscripción exitosa; se entregan al volver al checkout.
  const resultCardsRef = useRef<InscribedCardDto[]>([]);

  function completeEnrolled() {
    if (settledRef.current) return;
    settledRef.current = true;
    api
      .listCards()
      .then((cards) => {
        resultCardsRef.current = cards;
        setResult('success');
      })
      .catch(() => setResult('error'));
  }

  function completeCancelled() {
    if (settledRef.current) return;
    settledRef.current = true;
    setResult('error');
  }

  /** Cierra el flujo y vuelve al checkout (con la tarjeta nueva si hubo éxito). */
  function finish(outcome: EnrollResult) {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (outcome === 'success') {
      onEnrolledRef.current(resultCardsRef.current);
    } else {
      onCancelRef.current();
    }
  }

  useEnrollmentChannel(true, completeEnrolled);

  useEffect(() => {
    if (popup) {
      if (initiation.kind === 'form_post') {
        formRef.current?.submit();
      } else if (initiation.kind === 'url') {
        popup.location.href = initiation.url;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo debe arrancar una vez al montar
  }, []);

  // Retorno del popup: si vuelve con éxito refrescamos las tarjetas; si el
  // usuario canceló («volver» en Transbank) o cerró la pestaña a mano, mostramos
  // el error. En ambos casos el resultado se ve unos segundos antes de volver.
  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if (!isOneclickEnrollReturnMessage(event.data)) return;
      if (event.data.status === OneclickEnrollStatus.Success) {
        completeEnrolled();
      } else {
        completeCancelled();
      }
    }
    window.addEventListener('message', handleMessage);

    // Red de seguridad por si el popup se cierra sin postear (cierre manual).
    const interval = window.setInterval(() => {
      if (popup?.closed) {
        completeCancelled();
      }
    }, 800);

    return () => {
      window.removeEventListener('message', handleMessage);
      window.clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- listeners se montan una vez; los callbacks van por ref
  }, []);

  // El resultado se muestra unos segundos y luego vuelve solo; el botón lo adelanta.
  // Un intervalo lleva la cuenta regresiva visible; el timeout dispara el retorno.
  useEffect(() => {
    if (!result) return;
    setSecondsLeft(RESULT_AUTO_RETURN_MS / 1000);
    const timeout = window.setTimeout(
      () => finish(result),
      RESULT_AUTO_RETURN_MS,
    );
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, [result]);

  if (result) {
    const success = result === 'success';
    return (
      <div className="flex flex-col items-center gap-4 py-12 text-center">
        <span
          className={cn(
            'grid h-12 w-12 place-items-center rounded-full',
            success ? 'bg-success/12 text-success' : 'bg-danger/12 text-danger',
          )}
        >
          {success ? (
            <Check className="h-6 w-6" aria-hidden />
          ) : (
            <X className="h-6 w-6" aria-hidden />
          )}
        </span>
        <div role="status">
          <p className="font-semibold text-foreground">
            {success ? t('enrollSuccessTitle') : t('enrollErrorTitle')}
          </p>
          <p className="mt-1 max-w-xs text-sm text-muted">
            {success ? t('enrollSuccessBody') : t('enrollErrorBody')}
          </p>
          <p className="mt-2 text-xs text-muted" aria-live="polite">
            {t('enrollReturningIn', { seconds: secondsLeft })}
          </p>
        </div>
        {success ? (
          <Button onClick={() => finish('success')}>
            {t('enrollContinue')}
          </Button>
        ) : (
          <Button variant="secondary" onClick={() => finish('error')}>
            {t('enrollBack')}
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 py-12 text-center">
      <span className="text-primary">
        <Spinner className="h-7 w-7" />
      </span>
      <p role="status" className="text-muted">
        {popup ? t('enrollWaiting') : t('popupBlocked')}
      </p>
      {initiation.kind === 'form_post' && (
        <form
          ref={formRef}
          method="POST"
          action={initiation.url}
          target={ENROLL_LAUNCHER_WINDOW_NAME}
          className="hidden"
        >
          {Object.entries(initiation.fields).map(([key, value]) => (
            <input key={key} type="hidden" name={key} value={value} />
          ))}
        </form>
      )}
      <div className="flex items-center gap-4">
        {!popup && (
          <button
            type="button"
            onClick={() => formRef.current?.submit()}
            className="text-sm font-medium text-primary hover:underline"
          >
            {t('openManually')}
          </button>
        )}
        <button
          type="button"
          onClick={onCancel}
          className="text-sm font-medium text-muted hover:text-foreground"
        >
          {t('enrollCancel')}
        </button>
      </div>
    </div>
  );
}
