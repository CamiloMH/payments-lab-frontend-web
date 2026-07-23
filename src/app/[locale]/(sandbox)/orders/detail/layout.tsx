import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';

/** La página de detalle de orden es un client component, así que su título de pestaña se fija aquí. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  return { title: t('orderDetail') };
}

export default function OrderDetailLayout({
  children,
}: {
  children: ReactNode;
}) {
  return children;
}
