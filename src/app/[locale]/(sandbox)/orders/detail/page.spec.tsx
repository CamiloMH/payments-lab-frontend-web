import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import type { AnchorHTMLAttributes, ReactElement, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { OrderDto, OrderEventDto } from '@/lib/api-client';

type LinkMockProps = {
  href: string | { pathname: string; query?: Record<string, string> };
  children?: ReactNode;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'children'>;

const searchParams = new URLSearchParams({ id: 'order-1' });

vi.mock('next/navigation', () => ({
  useSearchParams: () => searchParams,
}));

vi.mock('@/lib/api-client', () => {
  class ApiError extends Error {
    constructor(
      public readonly statusCode: number,
      message: string,
    ) {
      super(message);
      this.name = 'ApiError';
    }
  }
  return {
    api: {
      getOrder: vi.fn(),
      getOrderTimeline: vi.fn(),
      getOrderTraces: vi.fn(),
      refundOrder: vi.fn(),
      cancelOrder: vi.fn(),
    },
    ApiError,
  };
});

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...props }: LinkMockProps) => (
    <a href={typeof href === 'string' ? href : href.pathname} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('@/components/checkout/checkout-form', () => ({
  CheckoutForm: ({ retryOrderId }: { retryOrderId?: string }) => (
    <p data-testid="checkout-form">retry:{retryOrderId}</p>
  ),
}));

import { api, ApiError } from '@/lib/api-client';

import OrderDetailPage from './page';

const messages = {
  orders: {
    loading: 'Cargando…',
    notFound: 'No se encontró la orden.',
    backToList: 'Órdenes',
    orderNumber: 'N.º de orden',
    total: 'Total',
    paymentMethod: 'Método de pago',
    timelineTitle: 'Historial',
    timelineEmpty: 'Sin eventos registrados.',
    traceTitle: 'Trazabilidad de pagos',
    traceEmpty: 'Sin trazas de pago registradas.',
    refund: 'Solicitar devolución',
    refundConfirm: '¿Confirmas la devolución?',
    refundConfirmYes: 'Sí, devolver',
    refundConfirmNo: 'No, volver',
    refundSuccess: 'La orden fue reembolsada.',
    refundError: 'No se pudo procesar la devolución. Intenta de nuevo.',
    cancel: 'Cancelar orden',
    cancelConfirm: '¿Confirmas cancelar esta orden?',
    cancelConfirmYes: 'Sí, cancelar',
    cancelConfirmNo: 'No, volver',
    cancelSuccess: 'La orden fue cancelada.',
    cancelError: 'No se pudo cancelar la orden. Intenta de nuevo.',
    retry: 'Reintentar pago',
    events: { order_created: 'Orden creada' },
  },
  checkoutResult: {
    status: {
      paid: '¡Pago aprobado!',
      payment_failed: 'El pago fue rechazado.',
      pending_payment: 'Tu pago está pendiente.',
      expired: 'La reserva expiró.',
      cancelled: 'Cancelaste la orden.',
      refunded: 'El pago se reembolsó.',
    },
  },
};

function renderWithIntl(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="es" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

function buildOrder(overrides: Partial<OrderDto> = {}): OrderDto {
  return {
    id: 'order-1',
    status: 'paid',
    totalClp: 19980,
    expiresAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    items: [
      {
        id: 'i1',
        productId: 'p1',
        productName: 'Mouse',
        unitPriceClp: 9990,
        quantity: 2,
      },
    ],
    ...overrides,
  };
}

function buildEvent(overrides: Partial<OrderEventDto> = {}): OrderEventDto {
  return {
    id: 'event-1',
    type: 'order_created',
    fromStatus: null,
    toStatus: 'pending_payment',
    provider: null,
    attemptId: null,
    detail: null,
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('OrderDetailPage', () => {
  beforeEach(() => {
    vi.mocked(api.getOrder).mockReset();
    vi.mocked(api.getOrderTimeline).mockReset().mockResolvedValue([]);
    vi.mocked(api.getOrderTraces).mockReset().mockResolvedValue([]);
    vi.mocked(api.refundOrder).mockReset();
    vi.mocked(api.cancelOrder).mockReset();
  });

  it('muestra "no encontrada" si la orden no existe', async () => {
    vi.mocked(api.getOrder).mockRejectedValue(new Error('404'));

    renderWithIntl(<OrderDetailPage />);

    expect(
      await screen.findByText('No se encontró la orden.'),
    ).toBeInTheDocument();
  });

  it('muestra el hero de estado, los ítems y el total', async () => {
    vi.mocked(api.getOrder).mockResolvedValue(buildOrder());

    renderWithIntl(<OrderDetailPage />);

    expect(await screen.findByText('¡Pago aprobado!')).toBeInTheDocument();
    expect(screen.getByText('Mouse')).toBeInTheDocument();
    expect(screen.getAllByText('$19.980')).toHaveLength(2);
  });

  it('muestra el número de orden agrupado cuando existe', async () => {
    vi.mocked(api.getOrder).mockResolvedValue(
      buildOrder({ orderNumber: '482910556378' }),
    );

    renderWithIntl(<OrderDetailPage />);

    await screen.findByText('¡Pago aprobado!');
    expect(screen.getByText('N.º de orden')).toBeInTheDocument();
    expect(screen.getByText('4829 1055 6378')).toBeInTheDocument();
  });

  it('no muestra el número de orden en órdenes antiguas sin número', async () => {
    vi.mocked(api.getOrder).mockResolvedValue(
      buildOrder({ orderNumber: null }),
    );

    renderWithIntl(<OrderDetailPage />);

    await screen.findByText('¡Pago aprobado!');
    expect(screen.queryByText('N.º de orden')).not.toBeInTheDocument();
  });

  it('muestra el timeline con las etiquetas traducidas', async () => {
    vi.mocked(api.getOrder).mockResolvedValue(buildOrder());
    vi.mocked(api.getOrderTimeline).mockResolvedValue([buildEvent()]);

    renderWithIntl(<OrderDetailPage />);

    expect(await screen.findByText('Orden creada')).toBeInTheDocument();
  });

  it('en una orden "paid", pide confirmación antes de devolver y llama a refundOrder al confirmar', async () => {
    vi.mocked(api.getOrder).mockResolvedValue(buildOrder({ status: 'paid' }));
    vi.mocked(api.refundOrder).mockResolvedValue(
      buildOrder({ status: 'refunded' }),
    );

    renderWithIntl(<OrderDetailPage />);
    await userEvent.click(await screen.findByText('Solicitar devolución'));

    expect(screen.getByText('¿Confirmas la devolución?')).toBeInTheDocument();
    expect(api.refundOrder).not.toHaveBeenCalled();

    await userEvent.click(screen.getByText('Sí, devolver'));

    expect(api.refundOrder).toHaveBeenCalledWith('order-1');
    expect(
      await screen.findByText('La orden fue reembolsada.'),
    ).toBeInTheDocument();
  });

  it('cancelar la confirmación de devolución no llama a la API', async () => {
    vi.mocked(api.getOrder).mockResolvedValue(buildOrder({ status: 'paid' }));

    renderWithIntl(<OrderDetailPage />);
    await userEvent.click(await screen.findByText('Solicitar devolución'));
    await userEvent.click(screen.getByText('No, volver'));

    expect(
      screen.queryByText('¿Confirmas la devolución?'),
    ).not.toBeInTheDocument();
    expect(api.refundOrder).not.toHaveBeenCalled();
  });

  it('un error de la API de refund muestra el mensaje de error', async () => {
    vi.mocked(api.getOrder).mockResolvedValue(buildOrder({ status: 'paid' }));
    vi.mocked(api.refundOrder).mockRejectedValue(
      new ApiError(409, 'La orden no está pagada'),
    );

    renderWithIntl(<OrderDetailPage />);
    await userEvent.click(await screen.findByText('Solicitar devolución'));
    await userEvent.click(screen.getByText('Sí, devolver'));

    expect(
      await screen.findByText('La orden no está pagada'),
    ).toBeInTheDocument();
  });

  it('en una orden "pending_payment", permite cancelar con confirmación', async () => {
    vi.mocked(api.getOrder).mockResolvedValue(
      buildOrder({ status: 'pending_payment' }),
    );
    vi.mocked(api.cancelOrder).mockResolvedValue(
      buildOrder({ status: 'cancelled' }),
    );

    renderWithIntl(<OrderDetailPage />);
    await userEvent.click(await screen.findByText('Cancelar orden'));
    await userEvent.click(screen.getByText('Sí, cancelar'));

    expect(api.cancelOrder).toHaveBeenCalledWith('order-1');
    expect(
      await screen.findByText('La orden fue cancelada.'),
    ).toBeInTheDocument();
  });

  it('en una orden "payment_failed", muestra cancelar y reintentar; reintentar monta CheckoutForm', async () => {
    vi.mocked(api.getOrder).mockResolvedValue(
      buildOrder({ status: 'payment_failed', id: 'order-9' }),
    );

    renderWithIntl(<OrderDetailPage />);
    await screen.findByText('Cancelar orden');
    await userEvent.click(screen.getByText('Reintentar pago'));

    expect(await screen.findByTestId('checkout-form')).toHaveTextContent(
      'retry:order-9',
    );
  });

  it('en una orden "cancelled", no muestra ninguna acción', async () => {
    vi.mocked(api.getOrder).mockResolvedValue(
      buildOrder({ status: 'cancelled' }),
    );

    renderWithIntl(<OrderDetailPage />);
    await screen.findByText('Cancelaste la orden.');

    expect(screen.queryByText('Solicitar devolución')).not.toBeInTheDocument();
    expect(screen.queryByText('Cancelar orden')).not.toBeInTheDocument();
    expect(screen.queryByText('Reintentar pago')).not.toBeInTheDocument();
  });

  it('el link "Órdenes" apunta a /orders', async () => {
    vi.mocked(api.getOrder).mockResolvedValue(buildOrder());

    renderWithIntl(<OrderDetailPage />);
    await screen.findByText('¡Pago aprobado!');

    expect(screen.getByText('Órdenes').closest('a')).toHaveAttribute(
      'href',
      '/orders',
    );
  });
});
