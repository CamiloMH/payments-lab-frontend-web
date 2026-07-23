import { setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';

import { Navbar } from '@/components/layout/navbar';
import { SandboxShell } from '@/components/layout/sandbox-shell';

/**
 * Layout del sandbox (tienda/carrito/tarjetas/checkout/cómo probar): monta la
 * navegación completa de la app, separada del header minimalista de la landing.
 *
 * `setRequestLocale` se repite aquí (además de en el layout raíz): next-intl
 * exige fijarlo en cada segmento de ruta que use traducciones server-side
 * para que el export estático pueda prerenderizarlo sin caer a `headers()`.
 *
 * `Navbar` (server) se pasa como prop a `SandboxShell` (client) porque el
 * carrito global (`CartProvider`) necesita 'use client' y este layout no.
 */
export default async function SandboxLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <SandboxShell navbar={<Navbar />}>{children}</SandboxShell>;
}
