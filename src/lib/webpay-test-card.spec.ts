import { describe, expect, it } from 'vitest';

import {
  TestCardResult,
  WEBPAY_TEST_CARD,
  WEBPAY_TEST_CARDS,
} from './webpay-test-card';

describe('webpay test cards', () => {
  it('incluye las 8 tarjetas de prueba de Transbank', () => {
    expect(WEBPAY_TEST_CARDS).toHaveLength(8);
  });

  it('tiene tarjetas aprobadas y rechazadas', () => {
    const results = WEBPAY_TEST_CARDS.map((card) => card.result);
    expect(results).toContain(TestCardResult.Approved);
    expect(results).toContain(TestCardResult.Rejected);
  });

  it('las Redcompra no piden CVV', () => {
    const redcompra = WEBPAY_TEST_CARDS.filter(
      (card) => card.type === 'Redcompra',
    );
    expect(redcompra).toHaveLength(3);
    expect(redcompra.every((card) => card.cvv === null)).toBe(true);
  });

  it('la tarjeta de referencia rápida es la primera (VISA aprobada)', () => {
    expect(WEBPAY_TEST_CARD.number).toBe(WEBPAY_TEST_CARDS[0].number);
    expect(WEBPAY_TEST_CARD.cvv).toBe('123');
  });
});
