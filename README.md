# payments-lab-frontend-web

Frontend web de un **sandbox de medios de pago**: una tienda demo bilingüe donde
puedes recorrer catálogo, carrito y checkout, y probar integraciones reales
(Webpay, Oneclick y Stripe) con sus flujos, estados y errores, sin cobrar dinero
de verdad. Consume la [API del backend](https://github.com/CamiloMH/payments-lab-api-service).

> Proyecto de portafolio. Demuestra la integración de medios de pago de punta a
> punta, no es un producto real.

## Características

- **Landing bilingüe** (es/en con next-intl, `localePrefix: 'always'`) con
  diagrama de arquitectura, tarjetas de prueba y palabra animada rotativa de los proveedores.
- **Tienda demo**: catálogo con stock en vivo por WebSocket, carrito
  multi-producto (con tope por stock disponible) y checkout.
- **Checkout multi-PSP** que renderiza el `PaymentInitiation` que devuelve la API
  sin conocer el proveedor: `form_post` con auto-submit (Webpay), `url` con
  redirect (Stripe) y `none` para cobro directo (Oneclick).
- **Inscripción de tarjetas Oneclick** en un popup, con pantalla de resultado y
  retorno automático al checkout.
- **Órdenes**: historial paginado, detalle con línea de tiempo y trazabilidad de
  pagos, reintento, cancelación y devolución.
- **Export estático** (`output: 'export'`) deployable a S3 + CloudFront, sin
  servidor Node propio.

## Stack

Next.js 15 (App Router) · React 19 · TypeScript · next-intl · Tailwind CSS v4 ·
socket.io-client · lucide-react · Vitest + Testing Library · pnpm.

## Requisitos

- Node.js ≥ 24 y **pnpm** (este proyecto no usa npm).
- El **backend** corriendo y accesible (por defecto `http://localhost:3001`).

## Puesta en marcha

```bash
pnpm install
cp .env.example .env        # define NEXT_PUBLIC_API_URL
pnpm dev                    # http://localhost:3000
```

Asegúrate de tener el backend levantado; el front resuelve la API desde
`NEXT_PUBLIC_API_URL` y envía la cookie de sesión en cada request (cross-origin).

### Variables de entorno

| Variable | Descripción |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Origen absoluto de la API (ej. `http://localhost:3001`). |

## Scripts

| Script | Qué hace |
| --- | --- |
| `pnpm dev` | Servidor de desarrollo en `http://localhost:3000`. |
| `pnpm build` | Genera el export estático en `out/`. |
| `pnpm test` | Tests (Vitest). |
| `pnpm test:coverage` | Tests con cobertura (umbral 95 %). |
| `pnpm lint` / `pnpm typecheck` | ESLint y chequeo de tipos. |

> Nota: no ejecutes `pnpm build` mientras `pnpm dev` está activo; puede corromper
> la carpeta `.next`.

## Tests

Cobertura mínima **95 %** (Vitest + Testing Library) sobre hooks, componentes
interactivos y el cliente de la API. Las rutas de `src/app/**` y los componentes
de `src/components/ui/**` quedan fuera del cómputo.

```bash
pnpm test
pnpm test:coverage
```

## Estructura

```
src/
  app/[locale]/      # rutas (App Router): landing, tienda, checkout, órdenes
  components/        # cart, checkout, orders, store, landing, layout, ui
  hooks/             # canales WebSocket (stock, orden, inscripción) y carrito
  lib/               # cliente de la API, formato, metadatos de PSP, utilidades
  i18n/              # navegación y routing de next-intl
messages/            # traducciones es / en
```

## Despliegue

Build estático (`output: 'export'`, imágenes sin optimizar) servible desde
S3 + CloudFront. El redirect de idioma y el mapeo a `index.html` se resuelven con
una CloudFront Function (`infra/cloudfront/viewer-request.js`), sin servidor Node.

## Licencia

Proyecto de portafolio de Camilo Muñoz. Uso educativo y de demostración.
