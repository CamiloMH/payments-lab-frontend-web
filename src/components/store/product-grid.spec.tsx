import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { PageDto, ProductDto } from '@/lib/api-client';
import type { CartContextValue } from '@/components/cart/cart-provider';
import type { ProductCardProps } from '@/components/store/product-card';

vi.mock('@/lib/api-client', () => ({
  api: { listProducts: vi.fn() },
}));

vi.mock('@/hooks/use-stock-channel', () => ({
  useStockChannel: vi.fn((initial: ProductDto[]) => initial),
}));

vi.mock('@/components/cart/cart-provider', () => ({
  useCartContext: vi.fn(),
}));

vi.mock('./product-card', () => ({
  ProductCard: ({ product, onAddToCart, addingToCart }: ProductCardProps) => (
    <div>
      <span>{product.name}</span>
      <button onClick={() => onAddToCart(product.id)} disabled={addingToCart}>
        {addingToCart ? 'agregando…' : 'agregar'}
      </button>
    </div>
  ),
}));

import { useCartContext } from '@/components/cart/cart-provider';
import { useStockChannel } from '@/hooks/use-stock-channel';
import { api } from '@/lib/api-client';

import { ProductGrid } from './product-grid';

const messages = {
  store: {
    loading: 'Cargando catálogo…',
    empty: 'Aún no hay productos en el catálogo.',
    addToCartError: 'No se pudo agregar el producto. Intenta de nuevo.',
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

function buildProduct(overrides: Partial<ProductDto> = {}): ProductDto {
  return {
    id: 'p1',
    name: 'Mouse',
    description: '',
    priceClp: 1000,
    imageUrl: null,
    available: 5,
    ...overrides,
  };
}

function buildPage(
  items: ProductDto[],
  overrides: Partial<PageDto<ProductDto>> = {},
): PageDto<ProductDto> {
  return {
    items,
    total: items.length,
    page: 1,
    pageSize: 12,
    totalPages: 1,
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

describe('ProductGrid', () => {
  beforeEach(() => {
    vi.mocked(api.listProducts).mockReset();
    vi.mocked(useStockChannel)
      .mockReset()
      .mockImplementation((initial) => initial);
    vi.mocked(useCartContext).mockReset().mockReturnValue(buildCartContext());
  });

  it('muestra el estado de carga', () => {
    vi.mocked(api.listProducts).mockReturnValue(new Promise(() => {}));

    renderWithIntl(<ProductGrid />);

    expect(screen.getByText('Cargando catálogo…')).toBeInTheDocument();
  });

  it('muestra el estado vacío cuando no hay productos', async () => {
    vi.mocked(api.listProducts).mockResolvedValue(
      buildPage([], { totalPages: 0 }),
    );

    renderWithIntl(<ProductGrid />);

    expect(
      await screen.findByText('Aún no hay productos en el catálogo.'),
    ).toBeInTheDocument();
  });

  it('renderiza una ProductCard por cada producto', async () => {
    vi.mocked(api.listProducts).mockResolvedValue(
      buildPage([
        buildProduct({ id: 'p1', name: 'Mouse' }),
        buildProduct({ id: 'p2', name: 'Teclado' }),
      ]),
    );

    renderWithIntl(<ProductGrid />);

    expect(await screen.findByText('Mouse')).toBeInTheDocument();
    expect(screen.getByText('Teclado')).toBeInTheDocument();
  });

  it('al cambiar de página vuelve a pedir el catálogo con el page nuevo', async () => {
    vi.mocked(api.listProducts).mockResolvedValue(
      buildPage([buildProduct({ id: 'p1', name: 'Mouse' })], { totalPages: 3 }),
    );

    renderWithIntl(<ProductGrid />);

    await screen.findByText('Mouse');
    expect(api.listProducts).toHaveBeenLastCalledWith(1, 12);

    await userEvent.click(
      screen.getByRole('button', { name: 'Ir a la página 2' }),
    );

    expect(api.listProducts).toHaveBeenLastCalledWith(2, 12);
  });

  it('agregar al carrito exitosamente llama a cart.add y abre el drawer', async () => {
    vi.mocked(api.listProducts).mockResolvedValue(
      buildPage([buildProduct({ id: 'p1' })]),
    );
    const add = vi.fn().mockResolvedValue(undefined);
    const open = vi.fn();
    vi.mocked(useCartContext).mockReturnValue(buildCartContext({ add, open }));

    renderWithIntl(<ProductGrid />);
    await userEvent.click(await screen.findByText('agregar'));

    expect(add).toHaveBeenCalledWith('p1', 1);
    expect(open).toHaveBeenCalled();
  });

  it('agregar al carrito con error muestra el mensaje de feedback de error y no abre el drawer', async () => {
    vi.mocked(api.listProducts).mockResolvedValue(
      buildPage([buildProduct({ id: 'p1' })]),
    );
    const add = vi.fn().mockRejectedValue(new Error('boom'));
    const open = vi.fn();
    vi.mocked(useCartContext).mockReturnValue(buildCartContext({ add, open }));

    renderWithIntl(<ProductGrid />);
    await userEvent.click(await screen.findByText('agregar'));

    expect(
      await screen.findByText(
        'No se pudo agregar el producto. Intenta de nuevo.',
      ),
    ).toBeInTheDocument();
    expect(open).not.toHaveBeenCalled();
  });

  it('marca addingToCart mientras la petición está en curso', async () => {
    vi.mocked(api.listProducts).mockResolvedValue(
      buildPage([buildProduct({ id: 'p1' })]),
    );
    let resolveAdd: () => void = () => {};
    const add = vi.fn().mockReturnValue(
      new Promise<void>((resolve) => {
        resolveAdd = resolve;
      }),
    );
    vi.mocked(useCartContext).mockReturnValue(buildCartContext({ add }));

    renderWithIntl(<ProductGrid />);
    await userEvent.click(await screen.findByText('agregar'));

    expect(await screen.findByText('agregando…')).toBeDisabled();

    resolveAdd();
    expect(await screen.findByText('agregar')).not.toBeDisabled();
  });
});
