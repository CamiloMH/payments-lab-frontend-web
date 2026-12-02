import { ImageResponse } from 'next/og';

import { SITE } from '@/lib/site';

/** Obligatorio con `output: 'export'`: el PNG se genera una sola vez en build. */
export const dynamic = 'force-static';

/** Tokens del tema de `globals.css`; las variables CSS no llegan a `next/og`. */
const COLORS = {
  background: '#050505',
  foreground: '#f2f2f0',
  muted: '#a1a1aa',
  primary: '#c6ff3d',
} as const;

const PROVIDERS = ['Webpay', 'Oneclick', 'Mercado Pago', 'Stripe'] as const;

/**
 * Vista previa que muestran LinkedIn, Slack o X al compartir el sitio. Es un
 * route handler y no la convención `opengraph-image` porque el layout raíz vive
 * bajo `[locale]`, y porque el export estático debe emitir un archivo `.png`
 * para que S3 lo sirva como imagen.
 *
 * @returns El PNG al que apunta `og:image` en la metadata del layout por idioma.
 */
export function GET(): ImageResponse {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 80,
        background: COLORS.background,
        color: COLORS.foreground,
        borderLeft: `16px solid ${COLORS.primary}`,
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontSize: 84 }}>Payments Lab</div>
        <div style={{ fontSize: 44, color: COLORS.primary, marginTop: 12 }}>
          {PROVIDERS.join('  ·  ')}
        </div>
      </div>
      <div style={{ display: 'flex', fontSize: 34, color: COLORS.muted }}>
        NestJS · Next.js · AWS
      </div>
      <div style={{ display: 'flex', fontSize: 34 }}>
        {new URL(SITE.url).host}
      </div>
    </div>,
    { width: SITE.ogImage.width, height: SITE.ogImage.height },
  );
}
