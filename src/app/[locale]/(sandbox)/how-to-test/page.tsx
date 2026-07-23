import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { CopyableValue } from '@/components/ui/copyable-value';
import { PageHeader } from '@/components/ui/page-header';
import { HowToTestAnchor } from '@/lib/how-to-test-anchors';
import { STRIPE_TEST_CARDS } from '@/lib/stripe-test-card';
import {
  TestCardResult,
  WEBPAY_TEST_BANK,
  WEBPAY_TEST_CARDS,
} from '@/lib/webpay-test-card';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  return { title: t('howToTest') };
}

export default async function HowToTestPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('howToTestPage');

  const steps = [t('steps.0'), t('steps.1'), t('steps.2'), t('steps.3')];

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <PageHeader
        eyebrow="Sandbox"
        title={t('title')}
        description={t('subtitle')}
      />

      <h2 className="mb-4 text-lg font-semibold text-foreground">
        {t('stepsTitle')}
      </h2>
      <ol className="stagger mb-12 flex flex-col gap-3">
        {steps.map((step, index) => (
          <li key={step} className="flex items-start gap-3.5">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/12 text-sm font-bold text-primary">
              {index + 1}
            </span>
            <span className="pt-0.5 text-[15px] text-foreground">{step}</span>
          </li>
        ))}
      </ol>

      <h2
        id={HowToTestAnchor.Transbank}
        className="mb-4 scroll-mt-24 text-lg font-semibold text-foreground"
      >
        {t('testCardsTitle')}
      </h2>
      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className="w-full min-w-[32rem] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="px-4 py-3 font-medium">
                {t('testCards.columns.type')}
              </th>
              <th className="px-4 py-3 font-medium">
                {t('testCards.columns.number')}
              </th>
              <th className="px-4 py-3 font-medium">
                {t('testCards.columns.cvv')}
              </th>
              <th className="px-4 py-3 font-medium">
                {t('testCards.columns.result')}
              </th>
            </tr>
          </thead>
          <tbody>
            {WEBPAY_TEST_CARDS.map((card) => {
              const approved = card.result === TestCardResult.Approved;
              return (
                <tr
                  key={card.number}
                  className="border-b border-border last:border-0"
                >
                  <td className="px-4 py-3 text-foreground">{card.type}</td>
                  <td className="px-4 py-3">
                    <CopyableValue value={card.number} />
                  </td>
                  <td className="px-4 py-3 font-mono text-muted">
                    {card.cvv ?? '-'}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={approved ? 'success' : 'danger'}>
                      {approved
                        ? t('testCards.results.approved')
                        : t('testCards.results.rejected')}
                    </Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-muted">
        {t('testCards.expiryNote')} {t('testCards.redcompraNote')}
      </p>

      <Card className="mt-6 p-6 sm:max-w-sm">
        <h3 className="font-semibold text-foreground">
          {t('webpayBank.title')}
        </h3>
        <dl className="mt-4 space-y-2.5 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted">{t('webpayBank.rut')}</dt>
            <dd className="font-mono text-foreground">
              {WEBPAY_TEST_BANK.rut}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted">{t('webpayBank.password')}</dt>
            <dd className="font-mono text-foreground">
              {WEBPAY_TEST_BANK.password}
            </dd>
          </div>
        </dl>
      </Card>

      <h2
        id={HowToTestAnchor.Stripe}
        className="mb-4 mt-12 scroll-mt-24 text-lg font-semibold text-foreground"
      >
        {t('stripeCards.title')}
      </h2>
      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className="w-full min-w-[32rem] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="px-4 py-3 font-medium">
                {t('stripeCards.columns.number')}
              </th>
              <th className="px-4 py-3 font-medium">
                {t('stripeCards.columns.situation')}
              </th>
            </tr>
          </thead>
          <tbody>
            {STRIPE_TEST_CARDS.map((card) => (
              <tr
                key={card.number}
                className="border-b border-border last:border-0"
              >
                <td className="whitespace-nowrap px-4 py-3">
                  <CopyableValue value={card.number} />
                </td>
                <td className="px-4 py-3 text-muted">
                  {t(
                    `stripeCards.situations.${card.situation}` as 'stripeCards.situations.success',
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-muted">{t('stripeCards.note')}</p>

      <p className="mt-8 rounded-2xl bg-surface-2 px-4 py-3 text-sm text-muted">
        {t('oneclickNote')}
      </p>
      <p className="mt-3 rounded-2xl bg-surface-2 px-4 py-3 text-sm text-muted">
        {t('mercadoPagoNote')}
      </p>
    </main>
  );
}
