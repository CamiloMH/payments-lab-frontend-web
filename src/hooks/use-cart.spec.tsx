import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../lib/api-client', () => ({
  api: {
    getCart: vi.fn(),
    addCartItem: vi.fn(),
    setCartItemQuantity: vi.fn(),
    removeCartItem: vi.fn(),
  },
}));

import { api } from '../lib/api-client';
import type { CartDto } from '../lib/api-client';
import { useCart } from './use-cart';

function buildCart(overrides: Partial<CartDto> = {}): CartDto {
  return { id: 'cart-1', items: [], ...overrides };
}

describe('useCart', () => {
  beforeEach(() => {
    vi.mocked(api.getCart).mockReset();
    vi.mocked(api.addCartItem).mockReset();
    vi.mocked(api.setCartItemQuantity).mockReset();
    vi.mocked(api.removeCartItem).mockReset();
  });

  it('carga el carrito al montar', async () => {
    vi.mocked(api.getCart).mockResolvedValue(
      buildCart({ items: [{ id: 'i1', productId: 'p1', quantity: 2 }] }),
    );

    const { result } = renderHook(() => useCart());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.cart?.items).toHaveLength(1);
  });

  it('addItem llama a la API y refresca el carrito', async () => {
    vi.mocked(api.getCart)
      .mockResolvedValueOnce(buildCart({ items: [] }))
      .mockResolvedValueOnce(
        buildCart({ items: [{ id: 'i1', productId: 'p1', quantity: 1 }] }),
      );
    vi.mocked(api.addCartItem).mockResolvedValue({
      id: 'i1',
      productId: 'p1',
      quantity: 1,
    });

    const { result } = renderHook(() => useCart());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.addItem('p1', 1);
    });

    expect(api.addCartItem).toHaveBeenCalledWith('p1', 1);
    expect(result.current.cart?.items).toHaveLength(1);
  });

  it('setItemQuantity llama a la API y refresca el carrito', async () => {
    vi.mocked(api.getCart).mockResolvedValue(buildCart({ items: [] }));
    vi.mocked(api.setCartItemQuantity).mockResolvedValue(null);

    const { result } = renderHook(() => useCart());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.setItemQuantity('p1', 0);
    });

    expect(api.setCartItemQuantity).toHaveBeenCalledWith('p1', 0);
  });

  it('removeItem llama a la API y refresca el carrito', async () => {
    vi.mocked(api.getCart).mockResolvedValue(buildCart({ items: [] }));
    vi.mocked(api.removeCartItem).mockResolvedValue(undefined);

    const { result } = renderHook(() => useCart());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.removeItem('p1');
    });

    expect(api.removeCartItem).toHaveBeenCalledWith('p1');
  });
});
