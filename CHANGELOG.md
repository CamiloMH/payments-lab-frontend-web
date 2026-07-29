# Changelog

Todos los cambios notables de este proyecto se documentan en este archivo.

El formato se basa en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/)
y el proyecto sigue [Versionado Semántico](https://semver.org/lang/es/).

## [1.0.0] - 2026-07-28

### Added

- **Número de orden** legible en el resultado de pago y en el detalle de la
  orden, agrupado en bloques de 4 para leerlo y dictarlo mejor.
- Pantalla de **resultado tras inscribir tarjeta Oneclick** (éxito o error)
  visible unos segundos con cuenta regresiva y botón para volver al instante.
- Botón para **copiar** los números de tarjeta de prueba, con feedback
  «Copiado», en la página «Cómo probar».
- **Paginación server-side** con páginas numeradas en órdenes y catálogo.
- **Palabra animada rotativa** (Oneclick → Webpay → Stripe) en el título del
  hero y micro-animación del icono del CTA «Entrar al sandbox».
- **Favicon** y títulos de pestaña localizados por página.

### Changed

- Título del hero: «Sandbox para integrar medios de pago».
- La etiqueta del `id` de la orden pasa a «Identificador de la orden» (antes
  «N.º de orden», que ahora corresponde al número de orden).
- **Mercado Pago** se muestra como «Próximamente» y se ordena al final, después
  de Stripe.
- Footer: enlaces separados a los repositorios de frontend y backend; el enlace
  de portafolio se simplifica a «Portafolio».
- El carrito limita la cantidad al stock disponible (al agregar y con «+»).
- Se quita «(tarjeta guardada)» de la etiqueta del método de pago.

### Fixed

- El resultado de pago quedaba en blanco tras reintentar con Oneclick una orden
  fallida: se fuerza el remonte de la vista al cambiar el estado en la URL.
- Error «Unexpected end of JSON input» al eliminar un ítem del carrito cuando la
  respuesta venía vacía.

### Removed

- Formulario y cliente de la API de creación de productos: la tienda es de solo lectura.

## [0.1.0] - 2026-07-08

### Added

- Landing bilingüe (**es/en** con next-intl, `localePrefix: 'always'`) con
  diagrama de arquitectura, tarjetas de prueba y CTAs a la tienda.
- **Tienda demo**: catálogo con stock en vivo por WebSocket, creación de
  productos, carrito multi-producto y checkout.
- `PaymentRedirector`: renderiza el `PaymentInitiation` que devuelve la API
  sin conocer el proveedor de pago (`form_post` con auto-submit, `url` con
  redirect, `none` para cobro directo).
- Página `/cards` para inscribir y administrar tarjetas Oneclick.
- **Export estático** (`output: 'export'`) deployable a S3 + CloudFront, sin
  servidor Node propio; API absoluta vía `NEXT_PUBLIC_API_URL` (cross-origin
  same-site con la API).
- CloudFront Function (`infra/cloudfront/viewer-request.js`) que reemplaza al
  middleware de next-intl para el redirect de idioma y el mapeo a
  `index.html` en el hosting estático.
- Suite de tests con **cobertura ≥ 95 %** (Vitest + Testing Library) sobre
  hooks, componentes interactivos y el cliente de la API.
- **Git hooks** (Husky + lint-staged + commitlint).
