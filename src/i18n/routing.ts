import { defineRouting } from 'next-intl/routing';

/** Locales soportados. El español es el idioma por defecto del sitio. */
export const routing = defineRouting({
  locales: ['es', 'en'],
  defaultLocale: 'es',
  // Siempre prefijo de idioma: `/` redirige a `/es`.
  localePrefix: 'always',
});

export type Locale = (typeof routing.locales)[number];
