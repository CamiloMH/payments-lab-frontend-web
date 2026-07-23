import { render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api-client', () => ({
  api: {
    getCart: vi.fn().mockResolvedValue({ id: 'cart-1', items: [] }),
    addCartItem: vi.fn(),
    setCartItemQuantity: vi.fn(),
    removeCartItem: vi.fn(),
    getProduct: vi.fn(),
    listProducts: vi
      .fn()
      .mockResolvedValue({
        items: [],
        total: 0,
        page: 1,
        pageSize: 12,
        totalPages: 0,
      }),
  },
}));

vi.mock('@/i18n/navigation', () => ({
  Link: ({ children, href }: { children: React.ReactNode; href: unknown }) => (
    <a href={typeof href === 'string' ? href : ''}>{children}</a>
  ),
}));

import { api } from '@/lib/api-client';

import { SandboxShell } from './sandbox-shell';

const messages = { cart: { openCart: 'Abrir carrito ({count} artículos)' } };

describe('SandboxShell', () => {
  it('renderiza la navbar y los children dentro del CartProvider global', async () => {
    render(
      <NextIntlClientProvider locale="es" messages={messages}>
        <SandboxShell navbar={<div data-testid="navbar">Navbar</div>}>
          <div data-testid="content">Contenido</div>
        </SandboxShell>
      </NextIntlClientProvider>,
    );

    expect(screen.getByTestId('navbar')).toBeInTheDocument();
    expect(screen.getByTestId('content')).toBeInTheDocument();
    await waitFor(() => expect(api.getCart).toHaveBeenCalled());
  });
});
