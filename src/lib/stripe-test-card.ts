/**
 * Situación esperada de cada tarjeta de prueba de Stripe. El valor es la clave
 * i18n bajo `howToTestPage.stripeCards.situations.*` que describe el resultado.
 */
export const StripeTestCardSituation = {
  Success: 'success',
  Authentication: 'authentication',
  Declined: 'declined',
  UnionPay: 'unionpay',
} as const;

export type StripeTestCardSituation =
  (typeof StripeTestCardSituation)[keyof typeof StripeTestCardSituation];

/** Tarjeta de prueba de Stripe: número y su situación (resuelta a texto vía i18n). */
export interface StripeTestCard {
  number: string;
  situation: StripeTestCardSituation;
}

/**
 * Tarjetas de prueba oficiales de Stripe. En todas se rellena el formulario con
 * cualquier fecha de caducidad futura, cualquier CVC y cualquier código postal.
 */
export const STRIPE_TEST_CARDS: readonly StripeTestCard[] = [
  { number: '4242 4242 4242 4242', situation: StripeTestCardSituation.Success },
  {
    number: '4000 0025 0000 3155',
    situation: StripeTestCardSituation.Authentication,
  },
  {
    number: '4000 0000 0000 9995',
    situation: StripeTestCardSituation.Declined,
  },
  {
    number: '6205 5000 0000 0000 004',
    situation: StripeTestCardSituation.UnionPay,
  },
];
