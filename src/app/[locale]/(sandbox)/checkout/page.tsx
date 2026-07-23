import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';

import { CheckoutForm } from '@/components/checkout/checkout-form';
import { EnrollReturnBridge } from '@/components/checkout/enroll-return-bridge';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  return { title: t('checkout') };
}

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('checkout');

  return (
    <main className="mx-auto max-w-xl px-6 py-12">
      {/* Si esta carga es el retorno del popup de inscripción, avisa a la pestaña original y se cierra. */}
      <Suspense fallback={null}>
        <EnrollReturnBridge />
      </Suspense>
      <PageHeader eyebrow="Checkout" title={t('title')} />
      <Card className="p-6 sm:p-8">
        <CheckoutForm />
      </Card>
    </main>
  );
}
