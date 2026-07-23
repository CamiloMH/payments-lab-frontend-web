'use client';

import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

import { CheckoutResultView } from '@/components/checkout/checkout-result-view';

function CheckoutResultContent() {
  const t = useTranslations('checkoutResult');
  const searchParams = useSearchParams();
  const orderId = searchParams.get('orderId');
  // El reintento vuelve a esta misma ruta cambiando solo `status` (ej. payment_failed -> paid).
  // Usar el query como `key` fuerza un remonte limpio de la vista para que salga del modo
  // «reintentando» y vuelva a consultar la orden; sin esto el resultado quedaría en blanco.
  const status = searchParams.get('status');

  return (
    <>
      <h1 className="mb-8 text-center text-sm font-semibold uppercase tracking-[0.08em] text-muted">
        {t('title')}
      </h1>
      {orderId ? (
        <CheckoutResultView
          key={`${orderId}:${status ?? ''}`}
          orderId={orderId}
        />
      ) : (
        <p className="text-center text-muted">{t('notFound')}</p>
      )}
    </>
  );
}

export default function CheckoutResultPage() {
  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      {/* useSearchParams exige un boundary; si no, Next fuerza CSR completo en el export estático. */}
      <Suspense fallback={null}>
        <CheckoutResultContent />
      </Suspense>
    </main>
  );
}
