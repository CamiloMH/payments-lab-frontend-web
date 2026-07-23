import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CartContextValue } from './cart-provider';

vi.mock('./cart-provider', async () => {
  const actual =
    await vi.importActual<typeof import('./cart-provider')>('./cart-provider');
  return { ...actual, useCartContext: vi.fn() };
});

import { useCartContext } from './cart-provider';
import { CartButton } from './cart-button';

const messages = {
  cart: {
    openCart: 'Abrir carrito ({count} artículos)',
  },
};

function renderWithIntl(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="es" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

function buildContext(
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

describe('CartButton', () => {
  beforeEach(() => {
    vi.mocked(useCartContext).mockReset();
  });

  it('no muestra el badge cuando el carrito está vacío', () => {
    vi.mocked(useCartContext).mockReturnValue(buildContext({ count: 0 }));

    renderWithIntl(<CartButton />);

    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });

  it('muestra el badge con la cantidad de ítems', () => {
    vi.mocked(useCartContext).mockReturnValue(buildContext({ count: 3 }));

    renderWithIntl(<CartButton />);

    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('trunca el badge a "99+" cuando hay más de 99 ítems', () => {
    vi.mocked(useCartContext).mockReturnValue(buildContext({ count: 150 }));

    renderWithIntl(<CartButton />);

    expect(screen.getByText('99+')).toBeInTheDocument();
  });

  it('al hacer click llama a toggle del contexto', async () => {
    const toggle = vi.fn();
    vi.mocked(useCartContext).mockReturnValue(
      buildContext({ count: 2, toggle }),
    );

    renderWithIntl(<CartButton />);

    await userEvent.click(screen.getByRole('button'));
    expect(toggle).toHaveBeenCalled();
  });
});
