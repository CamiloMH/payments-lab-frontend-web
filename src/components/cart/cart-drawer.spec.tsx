import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import type { AnchorHTMLAttributes, ReactElement, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CartContextValue, CartItemWithProduct } from './cart-provider';

type LinkMockProps = {
  href: string | { pathname: string; query?: Record<string, string> };
  children?: ReactNode;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'children'>;

vi.mock('./cart-provider', async () => {
  const actual =
    await vi.importActual<typeof import('./cart-provider')>('./cart-provider');
  return { ...actual, useCartContext: vi.fn() };
});

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...props }: LinkMockProps) => (
    <a href={typeof href === 'string' ? href : href.pathname} {...props}>
      {children}
    </a>
  ),
}));

import { useCartContext } from './cart-provider';
import { CartDrawer } from './cart-drawer';

const messages = {
  cart: {
    title: 'Carrito',
    loading: 'Cargando carrito…',
    empty: 'Tu carrito está vacío.',
    emptyCta: 'Ir a la tienda',
    quantity: 'Cantidad',
    decrease: 'Disminuir cantidad',
    increase: 'Aumentar cantidad',
    remove: 'Quitar',
    total: 'Total',
    goToCheckout: 'Ir a pagar',
    continueShopping: 'Seguir comprando',
    close: 'Cerrar carrito',
  },
};

function renderWithIntl(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="es" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

function buildItem(
  overrides: Partial<CartItemWithProduct> = {},
): CartItemWithProduct {
  return {
    id: 'i1',
    productId: 'p1',
    quantity: 2,
    product: {
      id: 'p1',
      name: 'Mouse',
      description: '',
      priceClp: 1000,
      imageUrl: null,
      available: 5,
    },
    ...overrides,
  };
}

function buildContext(
  overrides: Partial<CartContextValue> = {},
): CartContextValue {
  return {
    items: [],
    count: 0,
    totalClp: 0,
    loading: false,
    isOpen: true,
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

describe('CartDrawer', () => {
  beforeEach(() => {
    vi.mocked(useCartContext).mockReset();
  });

  it('no renderiza nada cuando el drawer está cerrado', () => {
    vi.mocked(useCartContext).mockReturnValue(buildContext({ isOpen: false }));

    renderWithIntl(<CartDrawer />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('muestra el estado de carga', () => {
    vi.mocked(useCartContext).mockReturnValue(
      buildContext({ isOpen: true, loading: true }),
    );

    renderWithIntl(<CartDrawer />);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('muestra el estado vacío con CTA a la tienda que cierra el drawer', async () => {
    const close = vi.fn();
    vi.mocked(useCartContext).mockReturnValue(
      buildContext({ isOpen: true, items: [], close }),
    );

    renderWithIntl(<CartDrawer />);
    expect(screen.getByText('Tu carrito está vacío.')).toBeInTheDocument();

    await userEvent.click(screen.getByText('Ir a la tienda'));
    expect(close).toHaveBeenCalled();
  });

  it('lista los ítems con nombre, precio y cantidad', () => {
    vi.mocked(useCartContext).mockReturnValue(
      buildContext({ isOpen: true, items: [buildItem()], totalClp: 2000 }),
    );

    renderWithIntl(<CartDrawer />);

    expect(screen.getByText('Mouse')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('con un ítem sin producto resuelto usa el id y precio 0, y muestra el badge de cantidad', () => {
    vi.mocked(useCartContext).mockReturnValue(
      buildContext({
        isOpen: true,
        count: 3,
        items: [buildItem({ product: undefined })],
      }),
    );

    renderWithIntl(<CartDrawer />);

    // Cae al productId como nombre y a $0 como precio; el header muestra el conteo (badge).
    expect(screen.getByText('p1')).toBeInTheDocument();
    expect(screen.getAllByText('$0').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText((_, el) => el?.textContent === '(3)')).toBeTruthy();
  });

  it('renderiza la imagen del producto cuando el ítem tiene imageUrl', () => {
    vi.mocked(useCartContext).mockReturnValue(
      buildContext({
        isOpen: true,
        items: [
          buildItem({
            product: {
              id: 'p1',
              name: 'Mouse',
              description: '',
              priceClp: 1000,
              imageUrl: 'https://picsum.photos/seed/p1/800/800',
              available: 5,
            },
          }),
        ],
      }),
    );

    renderWithIntl(<CartDrawer />);

    expect(screen.getByRole('img', { name: 'Mouse' })).toHaveAttribute(
      'src',
      'https://picsum.photos/seed/p1/800/800',
    );
  });

  it('aumentar/disminuir cantidad llama a setQty con el nuevo valor', async () => {
    const setQty = vi.fn();
    vi.mocked(useCartContext).mockReturnValue(
      buildContext({
        isOpen: true,
        items: [buildItem({ quantity: 2 })],
        setQty,
      }),
    );

    renderWithIntl(<CartDrawer />);

    await userEvent.click(screen.getByLabelText('Aumentar cantidad'));
    expect(setQty).toHaveBeenCalledWith('p1', 3);

    await userEvent.click(screen.getByLabelText('Disminuir cantidad'));
    expect(setQty).toHaveBeenCalledWith('p1', 1);
  });

  it('deshabilita "+" cuando la cantidad iguala el stock disponible del producto', async () => {
    const setQty = vi.fn();
    vi.mocked(useCartContext).mockReturnValue(
      buildContext({
        isOpen: true,
        setQty,
        items: [
          buildItem({
            quantity: 3,
            product: {
              id: 'p1',
              name: 'Mouse',
              description: '',
              priceClp: 1000,
              imageUrl: null,
              available: 3,
            },
          }),
        ],
      }),
    );

    renderWithIntl(<CartDrawer />);

    const increase = screen.getByLabelText('Aumentar cantidad');
    expect(increase).toBeDisabled();

    await userEvent.click(increase);
    expect(setQty).not.toHaveBeenCalled();
  });

  it('quitar un ítem llama a remove con el productId', async () => {
    const remove = vi.fn();
    vi.mocked(useCartContext).mockReturnValue(
      buildContext({ isOpen: true, items: [buildItem()], remove }),
    );

    renderWithIntl(<CartDrawer />);

    await userEvent.click(screen.getByLabelText('Quitar'));
    expect(remove).toHaveBeenCalledWith('p1');
  });

  it('"Ir a pagar" apunta a /checkout y cierra el drawer al hacer click', async () => {
    const close = vi.fn();
    vi.mocked(useCartContext).mockReturnValue(
      buildContext({ isOpen: true, items: [buildItem()], close }),
    );

    renderWithIntl(<CartDrawer />);

    const link = screen.getByText('Ir a pagar').closest('a');
    expect(link).toHaveAttribute('href', '/checkout');

    await userEvent.click(screen.getByText('Ir a pagar'));
    expect(close).toHaveBeenCalled();
  });

  it('"Seguir comprando" cierra el drawer', async () => {
    const close = vi.fn();
    vi.mocked(useCartContext).mockReturnValue(
      buildContext({ isOpen: true, items: [buildItem()], close }),
    );

    renderWithIntl(<CartDrawer />);

    await userEvent.click(screen.getByText('Seguir comprando'));
    expect(close).toHaveBeenCalled();
  });

  it('el botón de cerrar (X) cierra el drawer', async () => {
    const close = vi.fn();
    vi.mocked(useCartContext).mockReturnValue(
      buildContext({ isOpen: true, close }),
    );

    renderWithIntl(<CartDrawer />);

    await userEvent.click(screen.getByLabelText('Cerrar carrito'));
    expect(close).toHaveBeenCalled();
  });

  it('hacer click en el overlay cierra el drawer', () => {
    const close = vi.fn();
    vi.mocked(useCartContext).mockReturnValue(
      buildContext({ isOpen: true, close }),
    );

    renderWithIntl(<CartDrawer />);

    fireEvent.click(screen.getByTestId('cart-drawer-overlay'));
    expect(close).toHaveBeenCalled();
  });

  it('la tecla Escape cierra el drawer', () => {
    const close = vi.fn();
    vi.mocked(useCartContext).mockReturnValue(
      buildContext({ isOpen: true, close }),
    );

    renderWithIntl(<CartDrawer />);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(close).toHaveBeenCalled();
  });
});
