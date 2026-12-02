import { GeistMono } from 'geist/font/mono';
import { GeistSans } from 'geist/font/sans';
import type { Metadata } from 'next';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Space_Grotesk } from 'next/font/google';
import type { ReactNode } from 'react';

import { routing } from '@/i18n/routing';
import { SITE } from '@/lib/site';

import '../globals.css';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '700'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

/**
 * Metadata base por idioma. `title.template` antepone la marca a cada título de
 * página (`Payments · Órdenes`), y `title.default` es el título de las páginas
 * que no fijan el suyo. El segmento de página se localiza en cada `generateMetadata`.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  const appName = t('appName');
  const description = t('description');
  const images = [
    {
      url: SITE.ogImage.path,
      width: SITE.ogImage.width,
      height: SITE.ogImage.height,
      alt: description,
    },
  ];
  return {
    metadataBase: new URL(SITE.url),
    title: { template: `${appName} · %s`, default: appName },
    description,
    openGraph: {
      type: 'website',
      siteName: appName,
      title: appName,
      description,
      locale,
      images,
    },
    twitter: {
      card: 'summary_large_image',
      title: appName,
      description,
      images,
    },
  };
}

export const viewport = {
  themeColor: '#050505',
};

/** Pre-genera `/es` y `/en` en build (SSG). */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

/**
 * Layout raíz por idioma: fija el locale del request, valida el segmento,
 * monta el starfield de fondo (fijo, detrás de todo) y envuelve el árbol con
 * el provider de mensajes de next-intl. Tema único oscuro: sin toggle.
 */
export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  return (
    <html
      lang={locale}
      className={`${GeistSans.variable} ${GeistMono.variable} ${spaceGrotesk.variable}`}
    >
      <body className="min-h-screen antialiased">
        <NextIntlClientProvider>
          <div className="relative z-10">{children}</div>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
