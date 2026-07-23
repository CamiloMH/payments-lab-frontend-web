import {
  CreditCard,
  HelpCircle,
  Landmark,
  Wallet,
  Zap,
  type LucideIcon,
} from 'lucide-react';

import { PaymentProviderId } from '@/lib/payment-provider';

/** Presentación de un método de pago: icono representativo + clave i18n de su nombre. */
export interface PaymentMethodMeta {
  Icon: LucideIcon;
  /** Clave i18n del nombre visible (misma que expone el backend, p. ej. `paymentMethods.stripe`). */
  labelKey: string;
}

/**
 * Metadata visual de cada proveedor de pago, compartida por el selector de
 * checkout, la lista de órdenes y el detalle (DRY: una sola fuente de iconos y
 * claves de nombre). Las `labelKey` coinciden con las que emite la API.
 */
export const PAYMENT_METHOD_META: Record<PaymentProviderId, PaymentMethodMeta> =
  {
    [PaymentProviderId.Webpay]: {
      Icon: CreditCard,
      labelKey: 'paymentMethods.webpay',
    },
    [PaymentProviderId.Oneclick]: {
      Icon: Zap,
      labelKey: 'paymentMethods.oneclick',
    },
    [PaymentProviderId.Stripe]: {
      Icon: Landmark,
      labelKey: 'paymentMethods.stripe',
    },
    [PaymentProviderId.MercadoPago]: {
      Icon: Wallet,
      labelKey: 'paymentMethods.mercadoPago',
    },
  };

/** Presentación por defecto para un proveedor desconocido (defensivo). */
export const PAYMENT_METHOD_FALLBACK_META: PaymentMethodMeta = {
  Icon: HelpCircle,
  labelKey: 'paymentMethods.unknown',
};

/** Resuelve la metadata de un proveedor por su id, con fallback seguro. */
export function paymentMethodMeta(
  providerId: string | null | undefined,
): PaymentMethodMeta {
  if (!providerId) return PAYMENT_METHOD_FALLBACK_META;
  return (
    PAYMENT_METHOD_META[providerId as PaymentProviderId] ??
    PAYMENT_METHOD_FALLBACK_META
  );
}
