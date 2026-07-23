import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';

import type { OrderDto } from '@/lib/api-client';

type LinkMockProps = {
  href: string | { pathname: string; query?: Record<string, string> };
  children?: ReactNode;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'children'>;

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'es',
}));

vi.mock('@/lib/api-client', () => ({
  api: { getOrder: vi.fn() },
}));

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

import { api } from '@/lib/api-client';

import { CheckoutResultView } from './checkout-result-view';

function buildOrder(overrides: Partial<OrderDto> = {}): OrderDto {
  return {
    id: 'order-1',
    status: 'paid',
    totalClp: 9990,
    expiresAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    items: [],
    ...overrides,
  };
}

describe('CheckoutResultView', () => {
  beforeEach(() => {
    vi.mocked(api.getOrder).mockReset();
  });

  it('muestra el estado de carga', () => {
    vi.mocked(api.getOrder).mockReturnValue(new Promise(() => {}));

    render(<CheckoutResultView orderId="order-1" />);

    expect(screen.getByText('loading')).toBeInTheDocument();
  });

  it('consulta la orden con el orderId recibido', async () => {
    vi.mocked(api.getOrder).mockResolvedValue(buildOrder());

    render(<CheckoutResultView orderId="order-1" />);

    await screen.findByText('status.paid');
    expect(api.getOrder).toHaveBeenCalledWith('order-1');
  });

  it('muestra "orden no encontrada" cuando la API no devuelve una orden', async () => {
    vi.mocked(api.getOrder).mockResolvedValue(undefined as unknown as OrderDto);

    render(<CheckoutResultView orderId="order-1" />);

    expect(await screen.findByText('notFound')).toBeInTheDocument();
  });

  it.each([
    'paid',
    'payment_failed',
    'pending_payment',
    'expired',
    'cancelled',
    'refunded',
  ])('muestra el mensaje del status "%s"', async (status) => {
    vi.mocked(api.getOrder).mockResolvedValue(buildOrder({ status }));

    render(<CheckoutResultView orderId="order-1" />);

    expect(await screen.findByText(`status.${status}`)).toBeInTheDocument();
  });

  it('un status desconocido se muestra sin romper (tono neutral por defecto)', async () => {
    vi.mocked(api.getOrder).mockResolvedValue(
      buildOrder({ status: 'weird_status' }),
    );

    render(<CheckoutResultView orderId="order-1" />);

    expect(await screen.findByText('status.weird_status')).toBeInTheDocument();
  });

  it('el botón de reintentar solo aparece cuando el status es payment_failed', async () => {
    vi.mocked(api.getOrder).mockResolvedValue(buildOrder({ status: 'paid' }));

    render(<CheckoutResultView orderId="order-1" />);

    await screen.findByText('status.paid');
    expect(screen.queryByText('retry')).not.toBeInTheDocument();
  });

  it('al reintentar un pago fallido, renderiza CheckoutForm con el retryOrderId', async () => {
    vi.mocked(api.getOrder).mockResolvedValue(
      buildOrder({ id: 'order-7', status: 'payment_failed' }),
    );

    render(<CheckoutResultView orderId="order-7" />);
    await userEvent.click(await screen.findByText('retry'));

    expect(screen.getByTestId('checkout-form')).toHaveTextContent(
      'retry:order-7',
    );
  });

  it('el link "volver a la tienda" apunta a /store', async () => {
    vi.mocked(api.getOrder).mockResolvedValue(buildOrder());

    render(<CheckoutResultView orderId="order-1" />);

    expect(
      (await screen.findByText('backToStore')).closest('a'),
    ).toHaveAttribute('href', '/store');
  });

  it('el link "ver la orden" apunta al detalle de la orden', async () => {
    vi.mocked(api.getOrder).mockResolvedValue(buildOrder({ id: 'order-9' }));

    render(<CheckoutResultView orderId="order-9" />);

    expect((await screen.findByText('viewOrder')).closest('a')).toHaveAttribute(
      'href',
      '/orders/detail',
    );
  });

  it('muestra el identificador de la orden y el número de orden agrupado cuando existe', async () => {
    vi.mocked(api.getOrder).mockResolvedValue(
      buildOrder({ id: 'GTumiDKpkz5j2LjbTFr8A', orderNumber: '482910556378' }),
    );

    render(<CheckoutResultView orderId="GTumiDKpkz5j2LjbTFr8A" />);

    await screen.findByText('status.paid');
    // Identificador (id nanoid) y su etiqueta.
    expect(screen.getByText('orderId')).toBeInTheDocument();
    expect(screen.getByText('GTumiDKpkz5j2LjbTFr8A')).toBeInTheDocument();
    // Número de orden legible, agrupado en bloques de 4.
    expect(screen.getByText('orderNumber')).toBeInTheDocument();
    expect(screen.getByText('4829 1055 6378')).toBeInTheDocument();
  });

  it('oculta la fila de número de orden en órdenes antiguas sin número', async () => {
    vi.mocked(api.getOrder).mockResolvedValue(
      buildOrder({ orderNumber: null }),
    );

    render(<CheckoutResultView orderId="order-1" />);

    await screen.findByText('status.paid');
    expect(screen.queryByText('orderNumber')).not.toBeInTheDocument();
    expect(screen.getByText('orderId')).toBeInTheDocument();
  });

  it('renderiza las líneas de la orden con nombre, precio unitario y subtotal', async () => {
    vi.mocked(api.getOrder).mockResolvedValue(
      buildOrder({
        items: [
          {
            id: 'i1',
            productId: 'p1',
            productName: 'Mouse óptico',
            unitPriceClp: 9990,
            quantity: 2,
          },
        ],
      }),
    );

    render(<CheckoutResultView orderId="order-1" />);

    expect(await screen.findByText('Mouse óptico')).toBeInTheDocument();
    // Precio unitario × cantidad y subtotal (9990 × 2 = 19980).
    expect(screen.getByText('$9.990 × 2')).toBeInTheDocument();
    expect(screen.getByText('$19.980')).toBeInTheDocument();
  });

  it('muestra el monto de la orden y el método de pago con los últimos 4 dígitos', async () => {
    vi.mocked(api.getOrder).mockResolvedValue(
      buildOrder({
        totalClp: 19990,
        paymentMethod: 'stripe',
        cardLast4: '4242',
      }),
    );

    render(<CheckoutResultView orderId="order-1" />);

    expect(await screen.findByText('$19.990')).toBeInTheDocument();
    expect(screen.getByText('paymentMethods.stripe')).toBeInTheDocument();
    expect(screen.getByText('•••• 4242')).toBeInTheDocument();
  });
});
