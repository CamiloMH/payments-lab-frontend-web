import { describe, expect, it } from 'vitest';

import {
  PAYMENT_METHOD_FALLBACK_META,
  PAYMENT_METHOD_META,
  paymentMethodMeta,
} from './payment-method-meta';
import { PaymentProviderId } from './payment-provider';

describe('paymentMethodMeta', () => {
  it('resuelve la metadata de cada proveedor conocido con su labelKey', () => {
    expect(paymentMethodMeta(PaymentProviderId.Stripe).labelKey).toBe(
      'paymentMethods.stripe',
    );
    expect(paymentMethodMeta(PaymentProviderId.Webpay).labelKey).toBe(
      'paymentMethods.webpay',
    );
    expect(paymentMethodMeta(PaymentProviderId.Oneclick).labelKey).toBe(
      'paymentMethods.oneclick',
    );
    expect(paymentMethodMeta(PaymentProviderId.MercadoPago).labelKey).toBe(
      'paymentMethods.mercadoPago',
    );
  });

  it('cada proveedor tiene un icono asociado', () => {
    for (const meta of Object.values(PAYMENT_METHOD_META)) {
      expect(meta.Icon).toBeDefined();
    }
  });

  it('devuelve el fallback para null, undefined o un proveedor desconocido', () => {
    expect(paymentMethodMeta(null)).toBe(PAYMENT_METHOD_FALLBACK_META);
    expect(paymentMethodMeta(undefined)).toBe(PAYMENT_METHOD_FALLBACK_META);
    expect(paymentMethodMeta('proveedor_inexistente')).toBe(
      PAYMENT_METHOD_FALLBACK_META,
    );
    expect(PAYMENT_METHOD_FALLBACK_META.labelKey).toBe(
      'paymentMethods.unknown',
    );
  });
});
