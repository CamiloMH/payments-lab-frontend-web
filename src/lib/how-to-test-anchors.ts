/**
 * Ids de las secciones de `/how-to-test`. Se usan para posicionar al usuario en
 * el bloque de tarjetas del método elegido cuando entra desde el checkout con
 * "Ver tarjetas disponibles". Webpay y Oneclick comparten las tarjetas de
 * prueba de Transbank, así que apuntan al mismo bloque.
 */
export const HowToTestAnchor = {
  Transbank: 'transbank',
  Stripe: 'stripe',
} as const;
export type HowToTestAnchor =
  (typeof HowToTestAnchor)[keyof typeof HowToTestAnchor];
