import { redirect } from 'next/navigation';

import { routing } from '@/i18n/routing';

/**
 * Página raíz para el export estático (S3): con `localePrefix: 'always'` no
 * existe una ruta sin prefijo de idioma, así que `/` daría 404. Aquí se genera
 * un `index.html` que redirige al idioma por defecto (`/es`). Reemplaza al
 * middleware, que no corre en un sitio estático.
 */
export default function RootPage() {
  redirect(`/${routing.defaultLocale}`);
}
