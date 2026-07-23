/** Resultado que genera cada tarjeta de prueba en el ambiente de integración de Transbank. */
export const TestCardResult = {
  Approved: 'approved',
  Rejected: 'rejected',
} as const;

export type TestCardResult =
  (typeof TestCardResult)[keyof typeof TestCardResult];

/** Tarjeta de prueba de Transbank (integración): número, CVV (si aplica) y resultado esperado. */
export interface WebpayTestCard {
  type: string;
  number: string;
  /** `null` para las Redcompra, que no piden CVV. */
  cvv: string | null;
  result: TestCardResult;
}

/**
 * Tarjetas de prueba oficiales de Transbank para el ambiente de integración
 * (Webpay Plus / Oneclick). La expiración es cualquier fecha futura en todas.
 */
export const WEBPAY_TEST_CARDS: readonly WebpayTestCard[] = [
  {
    type: 'VISA',
    number: '4051 8856 0044 6623',
    cvv: '123',
    result: TestCardResult.Approved,
  },
  {
    type: 'AMEX',
    number: '3700 0000 0002 032',
    cvv: '1234',
    result: TestCardResult.Approved,
  },
  {
    type: 'Mastercard',
    number: '5186 0595 5959 0568',
    cvv: '123',
    result: TestCardResult.Rejected,
  },
  {
    type: 'Redcompra',
    number: '4051 8842 3993 7763',
    cvv: null,
    result: TestCardResult.Approved,
  },
  {
    type: 'Redcompra',
    number: '4511 3466 6003 7060',
    cvv: null,
    result: TestCardResult.Approved,
  },
  {
    type: 'Redcompra',
    number: '5186 0085 4123 3829',
    cvv: null,
    result: TestCardResult.Rejected,
  },
  {
    type: 'Prepago VISA',
    number: '4051 8860 0005 6590',
    cvv: '123',
    result: TestCardResult.Approved,
  },
  {
    type: 'Prepago Mastercard',
    number: '5186 1741 1062 9480',
    cvv: '123',
    result: TestCardResult.Rejected,
  },
];

/** Tarjeta de referencia rápida (la VISA aprobada) que se muestra inline en el checkout. */
export const WEBPAY_TEST_CARD = {
  number: WEBPAY_TEST_CARDS[0].number,
  cvv: WEBPAY_TEST_CARDS[0].cvv as string,
} as const;

/** Banco emisor de prueba (RUT + clave) para autenticar el pago en el sandbox de Transbank. */
export const WEBPAY_TEST_BANK = {
  rut: '11.111.111-1',
  password: '123',
} as const;
