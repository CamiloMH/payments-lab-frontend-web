import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import type { AnchorHTMLAttributes, ReactElement, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { EnrollLauncherProps } from '@/components/checkout/enroll-launcher';
import type { PaymentLauncherProps } from '@/components/checkout/payment-launcher';
import type {
  CheckoutResponseDto,
  InscribedCardDto,
  OrderDto,
  PaymentMethodDto,
} from '@/lib/api-client';
import { PaymentProviderId } from '@/lib/payment-provider';

vi.mock('@/lib/api-client', () => {
  class ApiError extends Error {
    constructor(
      public readonly statusCode: number,
      message: string,
      public readonly details?: unknown,
    ) {
      super(message);
      this.name = 'ApiError';
    }
  }

  return {
    api: {
      listPaymentMethods: vi.fn(),
      listCards: vi.fn(),
      checkout: vi.fn(),
      retryOrder: vi.fn(),
      enrollCard: vi.fn(),
    },
    ApiError,
  };
});

type LinkMockProps = {
  href: string | { pathname: string; query?: Record<string, string> };
  children?: ReactNode;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'children'>;

vi.mock('@/i18n/navigation', () => ({
  useRouter: vi.fn(() => ({ push: vi.fn() })),
  Link: ({ href, children, ...props }: LinkMockProps) => (
    <a href={typeof href === 'string' ? href : href.pathname} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('@/components/checkout/payment-launcher', () => ({
  PAYMENT_LAUNCHER_WINDOW_NAME: 'payment-launcher',
  PaymentLauncher: ({
    initiation,
    orderId,
    onSettled,
  }: PaymentLauncherProps) => (
    <div>
      <p data-testid="launcher-kind">{initiation.kind}</p>
      <button
        onClick={() =>
          onSettled({
            id: orderId,
            status: 'paid',
            totalClp: 0,
            expiresAt: '',
            createdAt: '',
            items: [],
          })
        }
      >
        volver sin redirect
      </button>
    </div>
  ),
}));

vi.mock('@/components/checkout/enroll-launcher', () => ({
  ENROLL_LAUNCHER_WINDOW_NAME: 'oneclick-enroll',
  EnrollLauncher: ({ initiation, onEnrolled }: EnrollLauncherProps) => (
    <div>
      <p data-testid="enroll-launcher">{initiation.kind}</p>
      <button
        onClick={() =>
          onEnrolled([{ id: 'card-new', cardType: 'Visa', cardLast4: '6623' }])
        }
      >
        simular inscrito
      </button>
    </div>
  ),
}));

const { refreshCartMock } = vi.hoisted(() => ({ refreshCartMock: vi.fn() }));
vi.mock('@/components/cart/cart-provider', () => ({
  useCartContext: () => ({ refresh: refreshCartMock }),
}));

import { useRouter } from '@/i18n/navigation';
import { api, ApiError } from '@/lib/api-client';

import { CheckoutForm } from './checkout-form';

const messages = {
  checkout: {
    choosePaymentMethod: 'Elige un método de pago',
    comingSoon: 'Próximamente',
    chooseCard: 'Elige una tarjeta',
    noCards: 'Aún no tienes tarjetas inscritas.',
    addCard: 'Agregar tarjeta',
    enrolling: 'Iniciando inscripción…',
    enrollError: 'No se pudo iniciar la inscripción.',
    viewAvailableCards: 'Ver tarjetas disponibles',
    pay: 'Pagar',
    startWebpay: 'Iniciar Webpay ↗',
    payWithOneclick: 'Pagar con Oneclick',
    processing: 'Procesando…',
    genericError: 'No se pudo iniciar el pago. Intenta de nuevo.',
  },
  howToTestPage: {
    testCardsTitle: 'Tarjetas de prueba (Transbank)',
    webpayCard: { number: 'Número', cvv: 'CVV' },
    webpayBank: { rut: 'RUT', password: 'Clave' },
  },
  paymentMethods: {
    webpay: 'Webpay Plus',
    oneclick: 'Oneclick (tarjeta guardada)',
    stripe: 'Stripe',
    mercadoPago: 'Mercado Pago',
  },
};

function renderWithIntl(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="es" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

function buildWebpayMethod(
  overrides: Partial<PaymentMethodDto> = {},
): PaymentMethodDto {
  return {
    id: PaymentProviderId.Webpay,
    labelKey: 'paymentMethods.webpay',
    requiresInscribedCard: false,
    ...overrides,
  };
}

function buildOneclickMethod(
  overrides: Partial<PaymentMethodDto> = {},
): PaymentMethodDto {
  return {
    id: PaymentProviderId.Oneclick,
    labelKey: 'paymentMethods.oneclick',
    requiresInscribedCard: true,
    ...overrides,
  };
}

function buildStripeMethod(
  overrides: Partial<PaymentMethodDto> = {},
): PaymentMethodDto {
  return {
    id: PaymentProviderId.Stripe,
    labelKey: 'paymentMethods.stripe',
    requiresInscribedCard: false,
    ...overrides,
  };
}

function buildMercadoPagoMethod(
  overrides: Partial<PaymentMethodDto> = {},
): PaymentMethodDto {
  return {
    id: PaymentProviderId.MercadoPago,
    labelKey: 'paymentMethods.mercadoPago',
    requiresInscribedCard: false,
    ...overrides,
  };
}

function buildCard(
  overrides: Partial<InscribedCardDto> = {},
): InscribedCardDto {
  return {
    id: 'card-1',
    cardType: 'Visa',
    cardLast4: '4242',
    ...overrides,
  };
}

function buildOrder(overrides: Partial<OrderDto> = {}): OrderDto {
  return {
    id: 'order-1',
    status: 'pending_payment',
    totalClp: 9990,
    expiresAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    items: [],
    ...overrides,
  };
}

function buildCheckoutResponse(
  overrides: Partial<CheckoutResponseDto> = {},
): CheckoutResponseDto {
  return {
    order: buildOrder(),
    initiation: { kind: 'none' },
    ...overrides,
  };
}

/** Los 4 métodos, entregados por la API en un orden arbitrario para probar el reordenamiento. */
const ALL_METHODS = [
  buildWebpayMethod(),
  buildMercadoPagoMethod(),
  buildStripeMethod(),
  buildOneclickMethod(),
];

describe('CheckoutForm', () => {
  let openSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.mocked(api.listPaymentMethods).mockReset().mockResolvedValue([]);
    vi.mocked(api.listCards).mockReset().mockResolvedValue([]);
    vi.mocked(api.checkout).mockReset();
    vi.mocked(api.retryOrder).mockReset();
    vi.mocked(api.enrollCard).mockReset();
    vi.mocked(useRouter)
      .mockReset()
      .mockReturnValue({ push: vi.fn() } as unknown as ReturnType<
        typeof useRouter
      >);
    refreshCartMock.mockReset();
    openSpy = vi.fn(
      () => ({ close: vi.fn(), location: { href: '' } }) as unknown as Window,
    );
    vi.stubGlobal('open', openSpy);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('ubica Oneclick primero, antes de Webpay, sin importar el orden de la API', async () => {
    vi.mocked(api.listPaymentMethods).mockResolvedValue(ALL_METHODS);

    renderWithIntl(<CheckoutForm />);
    await screen.findByLabelText('Oneclick (tarjeta guardada)');

    const providerValues = screen
      .getAllByRole('radio')
      .map((radio) => radio.getAttribute('value'));
    expect(providerValues).toEqual([
      PaymentProviderId.Oneclick,
      PaymentProviderId.Webpay,
      PaymentProviderId.Stripe,
      PaymentProviderId.MercadoPago,
    ]);
  });

  it('preselecciona el primer método distinto de Mercado Pago (Oneclick cuando está)', async () => {
    vi.mocked(api.listPaymentMethods).mockResolvedValue(ALL_METHODS);

    renderWithIntl(<CheckoutForm />);

    const oneclickRadio = await screen.findByLabelText(
      'Oneclick (tarjeta guardada)',
    );
    expect(oneclickRadio).toBeChecked();
    expect(api.listCards).toHaveBeenCalled();
  });

  it('preselecciona Webpay cuando Oneclick no está disponible', async () => {
    vi.mocked(api.listPaymentMethods).mockResolvedValue([
      buildWebpayMethod(),
      buildMercadoPagoMethod(),
    ]);

    renderWithIntl(<CheckoutForm />);

    expect(await screen.findByLabelText('Webpay Plus')).toBeChecked();
  });

  it('Mercado Pago aparece deshabilitado con "Próximamente" y no se puede seleccionar', async () => {
    vi.mocked(api.listPaymentMethods).mockResolvedValue(ALL_METHODS);

    renderWithIntl(<CheckoutForm />);
    await screen.findByLabelText('Oneclick (tarjeta guardada)');

    const mpRadio = screen.getByLabelText('Mercado Pago (Próximamente)');
    expect(mpRadio).toBeDisabled();

    await userEvent.click(mpRadio);
    expect(mpRadio).not.toBeChecked();
  });

  it('con Webpay seleccionado muestra el enlace a las tarjetas disponibles (info centralizada, sin tabla inline)', async () => {
    vi.mocked(api.listPaymentMethods).mockResolvedValue(ALL_METHODS);

    renderWithIntl(<CheckoutForm />);
    await userEvent.click(await screen.findByLabelText('Webpay Plus'));

    const link = screen.getByText('Ver tarjetas disponibles').closest('a');
    expect(link).toHaveAttribute('href', '/how-to-test#transbank');
    // Ya no se duplica la info: no hay tabla de tarjetas inline en el checkout.
    expect(
      screen.queryByText('Tarjetas de prueba (Transbank)'),
    ).not.toBeInTheDocument();
  });

  it('con Stripe seleccionado, el enlace apunta a la sección de tarjetas de Stripe', async () => {
    vi.mocked(api.listPaymentMethods).mockResolvedValue(ALL_METHODS);

    renderWithIntl(<CheckoutForm />);
    await userEvent.click(await screen.findByLabelText('Stripe'));

    expect(
      screen.getByText('Ver tarjetas disponibles').closest('a'),
    ).toHaveAttribute('href', '/how-to-test#stripe');
  });

  it('el bloque de Oneclick muestra el estado sin tarjetas, el botón de agregar y el enlace a Cómo probar', async () => {
    vi.mocked(api.listPaymentMethods).mockResolvedValue(ALL_METHODS);
    vi.mocked(api.listCards).mockResolvedValue([]);

    renderWithIntl(<CheckoutForm />);
    await screen.findByLabelText('Oneclick (tarjeta guardada)');

    expect(
      screen.getByText('Aún no tienes tarjetas inscritas.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Agregar tarjeta')).toBeInTheDocument();
    expect(
      screen.getByText('Ver tarjetas disponibles').closest('a'),
    ).toHaveAttribute('href', '/how-to-test#transbank');
  });

  it('lista las tarjetas inscritas dentro del bloque de Oneclick', async () => {
    vi.mocked(api.listPaymentMethods).mockResolvedValue(ALL_METHODS);
    vi.mocked(api.listCards).mockResolvedValue([
      buildCard({ cardType: 'Visa', cardLast4: '4242' }),
    ]);

    renderWithIntl(<CheckoutForm />);

    expect(await screen.findByText('Visa •••• 4242')).toBeInTheDocument();
  });

  it('"Agregar tarjeta" abre una pestaña nueva e inicia la inscripción', async () => {
    vi.mocked(api.listPaymentMethods).mockResolvedValue(ALL_METHODS);
    vi.mocked(api.enrollCard).mockResolvedValue({
      kind: 'form_post',
      url: 'https://tbk',
      fields: {},
    });

    renderWithIntl(<CheckoutForm />);
    await userEvent.click(await screen.findByText('Agregar tarjeta'));

    expect(openSpy).toHaveBeenCalledWith('about:blank', 'oneclick-enroll');
    expect(api.enrollCard).toHaveBeenCalled();
    expect(await screen.findByTestId('enroll-launcher')).toHaveTextContent(
      'form_post',
    );
  });

  it('al completarse la inscripción, vuelve al checkout con la tarjeta nueva seleccionada', async () => {
    vi.mocked(api.listPaymentMethods).mockResolvedValue(ALL_METHODS);
    vi.mocked(api.enrollCard).mockResolvedValue({
      kind: 'form_post',
      url: 'https://tbk',
      fields: {},
    });

    renderWithIntl(<CheckoutForm />);
    await userEvent.click(await screen.findByText('Agregar tarjeta'));
    await userEvent.click(await screen.findByText('simular inscrito'));

    expect(await screen.findByLabelText('Visa •••• 6623')).toBeChecked();
    expect(screen.getByText('Pagar con Oneclick')).not.toBeDisabled();
  });

  it('un error al inscribir muestra el mensaje de error y cierra la pestaña pre-abierta', async () => {
    const closeSpy = vi.fn();
    openSpy.mockReturnValue({
      close: closeSpy,
      location: { href: '' },
    } as unknown as Window);
    vi.mocked(api.listPaymentMethods).mockResolvedValue(ALL_METHODS);
    vi.mocked(api.enrollCard).mockRejectedValue(
      new ApiError(500, 'No se pudo iniciar la inscripción.'),
    );

    renderWithIntl(<CheckoutForm />);
    await userEvent.click(await screen.findByText('Agregar tarjeta'));

    expect(
      await screen.findByText('No se pudo iniciar la inscripción.'),
    ).toBeInTheDocument();
    expect(closeSpy).toHaveBeenCalled();
  });

  it('el botón de pago está deshabilitado sin proveedor seleccionado', async () => {
    vi.mocked(api.listPaymentMethods).mockResolvedValue([]);

    renderWithIntl(<CheckoutForm />);

    expect(await screen.findByText('Pagar')).toBeDisabled();
  });

  it('con Oneclick, el botón de pago se deshabilita hasta elegir una tarjeta', async () => {
    vi.mocked(api.listPaymentMethods).mockResolvedValue(ALL_METHODS);
    vi.mocked(api.listCards).mockResolvedValue([buildCard()]);

    renderWithIntl(<CheckoutForm />);
    await screen.findByText('Visa •••• 4242');

    expect(screen.getByText('Pagar con Oneclick')).toBeDisabled();

    await userEvent.click(screen.getByLabelText('Visa •••• 4242'));
    expect(screen.getByText('Pagar con Oneclick')).not.toBeDisabled();
  });

  it('en checkout con Webpay, pre-abre la pestaña ANTES de llamar a la API', async () => {
    vi.mocked(api.listPaymentMethods).mockResolvedValue(ALL_METHODS);
    vi.mocked(api.checkout).mockResolvedValue(
      buildCheckoutResponse({ initiation: { kind: 'url', url: 'https://x' } }),
    );

    renderWithIntl(<CheckoutForm />);
    await userEvent.click(await screen.findByLabelText('Webpay Plus'));
    await userEvent.click(screen.getByText('Iniciar Webpay ↗'));

    expect(openSpy).toHaveBeenCalledWith('about:blank', 'payment-launcher');
    expect(api.checkout).toHaveBeenCalledWith(
      PaymentProviderId.Webpay,
      undefined,
    );
  });

  it('en checkout con Oneclick, llama a checkout con la tarjeta elegida, sin abrir pestaña', async () => {
    vi.mocked(api.listPaymentMethods).mockResolvedValue(ALL_METHODS);
    vi.mocked(api.listCards).mockResolvedValue([buildCard({ id: 'card-1' })]);
    vi.mocked(api.checkout).mockResolvedValue(
      buildCheckoutResponse({ initiation: { kind: 'none' } }),
    );

    renderWithIntl(<CheckoutForm />);
    await userEvent.click(await screen.findByLabelText('Visa •••• 4242'));
    await userEvent.click(screen.getByText('Pagar con Oneclick'));

    expect(api.checkout).toHaveBeenCalledWith(
      PaymentProviderId.Oneclick,
      'card-1',
    );
    expect(openSpy).not.toHaveBeenCalled();
    expect(await screen.findByTestId('launcher-kind')).toHaveTextContent(
      'none',
    );
  });

  it('con retryOrderId, llama a api.retryOrder en vez de api.checkout', async () => {
    vi.mocked(api.listPaymentMethods).mockResolvedValue([buildWebpayMethod()]);
    vi.mocked(api.retryOrder).mockResolvedValue(buildCheckoutResponse());

    renderWithIntl(<CheckoutForm retryOrderId="order-42" />);
    await userEvent.click(await screen.findByLabelText('Webpay Plus'));
    await userEvent.click(screen.getByText('Iniciar Webpay ↗'));

    expect(api.retryOrder).toHaveBeenCalledWith(
      'order-42',
      PaymentProviderId.Webpay,
      undefined,
    );
    expect(api.checkout).not.toHaveBeenCalled();
  });

  it('un error ApiError durante el submit muestra el mensaje y cierra la pestaña pre-abierta', async () => {
    const closeSpy = vi.fn();
    openSpy.mockReturnValue({
      close: closeSpy,
      location: { href: '' },
    } as unknown as Window);
    vi.mocked(api.listPaymentMethods).mockResolvedValue([buildWebpayMethod()]);
    vi.mocked(api.checkout).mockRejectedValue(
      new ApiError(400, 'Stock insuficiente para completar la compra'),
    );

    renderWithIntl(<CheckoutForm />);
    await userEvent.click(await screen.findByLabelText('Webpay Plus'));
    await userEvent.click(screen.getByText('Iniciar Webpay ↗'));

    expect(
      await screen.findByText('Stock insuficiente para completar la compra'),
    ).toBeInTheDocument();
    expect(closeSpy).toHaveBeenCalled();
  });

  it('un error genérico durante el submit muestra el mensaje por defecto', async () => {
    vi.mocked(api.listPaymentMethods).mockResolvedValue([buildWebpayMethod()]);
    vi.mocked(api.checkout).mockRejectedValue(new Error('network down'));

    renderWithIntl(<CheckoutForm />);
    await userEvent.click(await screen.findByLabelText('Webpay Plus'));
    await userEvent.click(screen.getByText('Iniciar Webpay ↗'));

    expect(
      await screen.findByText('No se pudo iniciar el pago. Intenta de nuevo.'),
    ).toBeInTheDocument();
  });

  it('cuando el launcher resuelve la orden, navega al resultado con router.push', async () => {
    const push = vi.fn();
    vi.mocked(useRouter).mockReturnValue({ push } as unknown as ReturnType<
      typeof useRouter
    >);
    vi.mocked(api.listPaymentMethods).mockResolvedValue([buildWebpayMethod()]);
    vi.mocked(api.checkout).mockResolvedValue(
      buildCheckoutResponse({
        order: buildOrder({ id: 'order-9', status: 'paid' }),
        initiation: { kind: 'none' },
      }),
    );

    renderWithIntl(<CheckoutForm />);
    await userEvent.click(await screen.findByLabelText('Webpay Plus'));
    await userEvent.click(screen.getByText('Iniciar Webpay ↗'));
    await screen.findByTestId('launcher-kind');

    await userEvent.click(screen.getByText('volver sin redirect'));

    expect(push).toHaveBeenCalledWith(
      '/checkout/result?orderId=order-9&status=paid',
    );
  });

  it('al resolverse la orden, refresca el carrito para limpiar la badge del checkout consumido', async () => {
    vi.mocked(api.listPaymentMethods).mockResolvedValue([buildWebpayMethod()]);
    vi.mocked(api.checkout).mockResolvedValue(
      buildCheckoutResponse({
        order: buildOrder({ id: 'order-9', status: 'paid' }),
        initiation: { kind: 'none' },
      }),
    );

    renderWithIntl(<CheckoutForm />);
    await userEvent.click(await screen.findByLabelText('Webpay Plus'));
    await userEvent.click(screen.getByText('Iniciar Webpay ↗'));
    await screen.findByTestId('launcher-kind');

    await userEvent.click(screen.getByText('volver sin redirect'));

    expect(refreshCartMock).toHaveBeenCalled();
  });
});
