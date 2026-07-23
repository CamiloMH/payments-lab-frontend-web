import { describe, expect, it } from 'vitest';

import { STRIPE_TEST_CARDS, StripeTestCardSituation } from './stripe-test-card';

describe('stripe test cards', () => {
  it('incluye las 4 tarjetas de prueba oficiales de Stripe', () => {
    expect(STRIPE_TEST_CARDS).toHaveLength(4);
  });

  it('la primera es la de pago exitoso sin autenticación (4242…)', () => {
    expect(STRIPE_TEST_CARDS[0].number).toBe('4242 4242 4242 4242');
    expect(STRIPE_TEST_CARDS[0].situation).toBe(
      StripeTestCardSituation.Success,
    );
  });

  it('cubre las cuatro situaciones esperadas', () => {
    const situations = STRIPE_TEST_CARDS.map((card) => card.situation);
    expect(situations).toEqual([
      StripeTestCardSituation.Success,
      StripeTestCardSituation.Authentication,
      StripeTestCardSituation.Declined,
      StripeTestCardSituation.UnionPay,
    ]);
  });
});
