import { fileURLToPath } from 'node:url';

import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Fija la raíz del proyecto: evita que Next confunda un lockfile ajeno
  // (ej. uno en el home del usuario) con la raíz del proyecto.
  outputFileTracingRoot: fileURLToPath(new URL('.', import.meta.url)),
  // Genera `out/` como HTML/JS/CSS estáticos, deployable a un CDN sin servidor Node.
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
};

export default withNextIntl(nextConfig);
