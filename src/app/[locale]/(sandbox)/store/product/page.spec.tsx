import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import type { AnchorHTMLAttributes, ReactElement, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CartContextValue } from '@/components/cart/cart-provider';
import type { ProductDto } from '@/lib/api-client';

type LinkMockProps = {
  href: string | { pathname: string; query?: Record<string, string> };
  children?: ReactNode;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'children'>;

const searchParams = new URLSearchParams({ id: 'p1' });

vi.mock('next/navigation', () => ({
  useSearchParams: () => searchParams,
}));

vi.mock('@/lib/api-client', () => ({
  api: { getProduct: vi.fn() },
}));

vi.mock('@/components/cart/cart-provider', () => ({
  useCartContext: vi.fn(),
}));

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...props }: LinkMockProps) => (
    <a href={typeof href === 'string' ? href : href.pathname} {...props}>
      {children}
    </a>
  ),
}));

import { useCartContext } from '@/components/cart/cart-provider';
import { api } from '@/lib/api-client';

import ProductDetailPage from './page';

const messages = {
  store: {
    loading: 'Cargando catálogo…',
    productNotFound: 'No se encontró el producto.',
    soldOut: 'Agotado',
    unitsAvailable: '{count} disponibles',
    addToCart: 'Agregar al carrito',
  },
};

function renderWithIntl(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="es" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

function buildProduct(overrides: Partial<ProductDto> = {}): ProductDto {
  return {
    id: 'p1',
    name: 'Mouse',
    description: 'Un mouse',
    priceClp: 9990,
    imageUrl: null,
    available: 5,
    ...overrides,
  };
}

function buildCartContext(
  overrides: Partial<CartContextValue> = {},
): CartContextValue {
  return {
    items: [],
    count: 0,
    totalClp: 0,
    loading: false,
    isOpen: false,
    open: vi.fn(),
    close: vi.fn(),
    toggle: vi.fn(),
    add: vi.fn(),
    setQty: vi.fn(),
    remove: vi.fn(),
    refresh: vi.fn(),
    ...overrides,
  };
}

describe('ProductDetailPage', () => {
  beforeEach(() => {
    vi.mocked(api.getProduct).mockReset();
    vi.mocked(useCartContext).mockReset().mockReturnValue(buildCartContext());
  });

  it('agregar al carrito llama a cart.add y abre el drawer', async () => {
    vi.mocked(api.getProduct).mockResolvedValue(buildProduct());
    const add = vi.fn().mockResolvedValue(undefined);
    const open = vi.fn();
    vi.mocked(useCartContext).mockReturnValue(buildCartContext({ add, open }));

    renderWithIntl(<ProductDetailPage />);

    await userEvent.click(await screen.findByText('Agregar al carrito'));

    expect(add).toHaveBeenCalledWith('p1', 1);
    expect(open).toHaveBeenCalled();
  });

  it('deshabilita el botón de agregar cuando el producto está agotado', async () => {
    vi.mocked(api.getProduct).mockResolvedValue(buildProduct({ available: 0 }));

    renderWithIntl(<ProductDetailPage />);

    expect(await screen.findByText('Agregar al carrito')).toBeDisabled();
  });

  it('renderiza la imagen del producto cuando imageUrl está presente', async () => {
    vi.mocked(api.getProduct).mockResolvedValue(
      buildProduct({ imageUrl: 'https://picsum.photos/seed/p1/800/800' }),
    );

    renderWithIntl(<ProductDetailPage />);

    expect(await screen.findByRole('img', { name: 'Mouse' })).toHaveAttribute(
      'src',
      'https://picsum.photos/seed/p1/800/800',
    );
  });
});
