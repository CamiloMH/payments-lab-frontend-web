import type { ReactNode } from 'react';

/**
 * Layout raíz mínimo. El `<html>`/`<body>` reales viven en `[locale]/layout.tsx`
 * (para fijar `lang` por idioma); este layout solo existe para que Next permita
 * una página raíz (`app/page.tsx`) que redirige `/` al idioma por defecto en el
 * export estático, donde no hay middleware que lo haga. Ver next-intl:
 * routing/middleware "Usage without middleware (static export)".
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
