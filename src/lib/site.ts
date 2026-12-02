/** Constantes del sitio: enlaces externos usados en la landing y el footer. */
export const SITE = {
  /** URL pública canónica; base de las URLs absolutas de Open Graph. */
  url: 'https://payments.camilomunoz.dev',
  /** Imagen de vista previa de enlaces, generada en build por `app/og.png/route.tsx`. */
  ogImage: { path: '/og.png', width: 1200, height: 630 },
  /** Repositorio del frontend (esta app). */
  webGithubUrl: 'https://github.com/CamiloMH/payments-lab-frontend-web',
  /** Repositorio del backend (API NestJS). */
  apiGithubUrl: 'https://github.com/CamiloMH/payments-lab-api-service',
  portfolioUrl: 'https://camilomunoz.dev',
} as const;
