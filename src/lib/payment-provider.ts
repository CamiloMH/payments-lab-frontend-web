/** Ids de proveedor de pago, en paridad con `PaymentProviderId` del backend (`payments-lab-api-service`). */
export const PaymentProviderId = {
  Webpay: 'transbank_webpay_plus',
  Oneclick: 'transbank_oneclick',
  MercadoPago: 'mercado_pago_checkout_pro',
  Stripe: 'stripe',
} as const;

export type PaymentProviderId =
  (typeof PaymentProviderId)[keyof typeof PaymentProviderId];
