import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import type { AnchorHTMLAttributes, ReactElement, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { OrderDto, PageDto } from '@/lib/api-client';

type LinkMockProps = {
  href: string | { pathname: string; query?: Record<string, string> };
  children?: ReactNode;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'children'>;

vi.mock('@/lib/api-client', () => ({
  api: { listOrders: vi.fn() },
}));

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...props }: LinkMockProps) => {
    const resolvedHref =
      typeof href === 'string'
        ? href
        : `${href.pathname}${href.query ? `?${new URLSearchParams(href.query).toString()}` : ''}`;
    return (
      <a href={resolvedHref} {...props}>
        {children}
      </a>
    );
  },
}));

import { api } from '@/lib/api-client';

import { OrdersList } from './orders-list';

const messages = {
  orders: {
    loading: 'Cargando órdenes…',
    empty: 'Aún no tienes órdenes.',
    emptyCta: 'Ir a la tienda',
    itemCount: '{count, plural, one {# ítem} other {# ítems}}',
    status: {
      pending_payment: 'Pendiente',
      paid: 'Pagado',
      payment_failed: 'Rechazado',
      expired: 'Expirado',
      cancelled: 'Cancelado',
      refunded: 'Reembolsado',
    },
  },
  paymentMethods: {
    webpay: 'Webpay Plus',
    oneclick: 'Oneclick (tarjeta guardada)',
    mercadoPago: 'Mercado Pago',
    stripe: 'Stripe',
    unknown: 'Método desconocido',
  },
  pagination: {
    label: 'Paginación',
    previous: 'Anterior',
    next: 'Siguiente',
    goToPage: 'Ir a la página {page}',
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
    createdAt: new Date('2026-01-05T12:00:00Z').toISOString(),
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

function buildPage(
  items: OrderDto[],
  overrides: Partial<PageDto<OrderDto>> = {},
): PageDto<OrderDto> {
  return {
    items,
    total: items.length,
    page: 1,
    pageSize: 8,
    totalPages: 1,
    ...overrides,
  };
}

describe('OrdersList', () => {
  beforeEach(() => {
    vi.mocked(api.listOrders).mockReset();
  });

  it('muestra el estado de carga', () => {
    vi.mocked(api.listOrders).mockReturnValue(new Promise(() => {}));

    renderWithIntl(<OrdersList />);

    expect(screen.getByText('Cargando órdenes…')).toBeInTheDocument();
  });

  it('muestra el estado vacío con CTA a la tienda', async () => {
    vi.mocked(api.listOrders).mockResolvedValue(
      buildPage([], { totalPages: 0 }),
    );

    renderWithIntl(<OrdersList />);

    expect(
      await screen.findByText('Aún no tienes órdenes.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Ir a la tienda').closest('a')).toHaveAttribute(
      'href',
      '/store',
    );
  });

  it('lista las órdenes con badge de estado, total y cantidad de ítems', async () => {
    vi.mocked(api.listOrders).mockResolvedValue(buildPage([buildOrder()]));

    renderWithIntl(<OrdersList />);

    expect(await screen.findByText('Pagado')).toBeInTheDocument();
    expect(screen.getByText('$19.980')).toBeInTheDocument();
    expect(screen.getByText('1 ítem')).toBeInTheDocument();
  });

  it('muestra el método de pago con nombre y últimos 4 dígitos', async () => {
    vi.mocked(api.listOrders).mockResolvedValue(
      buildPage([buildOrder({ paymentMethod: 'stripe', cardLast4: '4242' })]),
    );

    renderWithIntl(<OrdersList />);

    expect(await screen.findByText('Stripe')).toBeInTheDocument();
    expect(screen.getByText('•••• 4242')).toBeInTheDocument();
  });

  it('cada fila enlaza al detalle de la orden por id', async () => {
    vi.mocked(api.listOrders).mockResolvedValue(
      buildPage([buildOrder({ id: 'order-42' })]),
    );

    renderWithIntl(<OrdersList />);

    const row = await screen.findByText('Pagado');
    expect(row.closest('a')).toHaveAttribute(
      'href',
      '/orders/detail?id=order-42',
    );
  });

  it('al cambiar de página vuelve a pedir las órdenes con el page nuevo', async () => {
    vi.mocked(api.listOrders).mockResolvedValue(
      buildPage([buildOrder({ id: 'order-1' })], { totalPages: 3 }),
    );

    renderWithIntl(<OrdersList />);

    await screen.findByText('Pagado');
    expect(api.listOrders).toHaveBeenLastCalledWith(1, 8);

    await userEvent.click(
      screen.getByRole('button', { name: 'Ir a la página 2' }),
    );

    expect(api.listOrders).toHaveBeenLastCalledWith(2, 8);
  });

  it('un estado desconocido usa el meta de fallback sin romper la fila', async () => {
    vi.mocked(api.listOrders).mockResolvedValue(
      buildPage([buildOrder({ status: 'weird_status' })]),
    );

    renderWithIntl(<OrdersList />);

    // La fila se renderiza igual (total visible) aunque el estado no tenga meta propio.
    expect(await screen.findByText('$19.980')).toBeInTheDocument();
  });

  it('si falla la carga, muestra el estado vacío en vez de romperse', async () => {
    vi.mocked(api.listOrders).mockRejectedValue(new Error('boom'));

    renderWithIntl(<OrdersList />);

    expect(
      await screen.findByText('Aún no tienes órdenes.'),
    ).toBeInTheDocument();
  });
});
