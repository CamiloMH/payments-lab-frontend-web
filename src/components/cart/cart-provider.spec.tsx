import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api-client', () => ({
  api: {
    getCart: vi.fn(),
    addCartItem: vi.fn(),
    setCartItemQuantity: vi.fn(),
    removeCartItem: vi.fn(),
    getProduct: vi.fn(),
  },
}));

import { api, type CartDto, type ProductDto } from '@/lib/api-client';

import { CartProvider, useCartContext } from './cart-provider';

function buildCart(overrides: Partial<CartDto> = {}): CartDto {
  return { id: 'cart-1', items: [], ...overrides };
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

function wrapper({ children }: { children: ReactNode }) {
  return <CartProvider>{children}</CartProvider>;
}

describe('CartProvider / useCartContext', () => {
  beforeEach(() => {
    vi.mocked(api.getCart).mockReset().mockResolvedValue(buildCart());
    vi.mocked(api.addCartItem).mockReset();
    vi.mocked(api.setCartItemQuantity).mockReset();
    vi.mocked(api.removeCartItem).mockReset();
    vi.mocked(api.getProduct)
      .mockReset()
      .mockImplementation((id: string) =>
        Promise.resolve(buildProduct({ id })),
      );
  });

  it('lanza si se usa fuera de CartProvider', () => {
    expect(() => renderHook(() => useCartContext())).toThrow(/CartProvider/);
  });

  it('une los ítems del carrito con el catálogo (nombre/precio) y calcula count/totalClp', async () => {
    vi.mocked(api.getCart).mockResolvedValue(
      buildCart({
        items: [
          { id: 'i1', productId: 'p1', quantity: 2 },
          { id: 'i2', productId: 'p2', quantity: 3 },
        ],
      }),
    );
    vi.mocked(api.getProduct).mockImplementation((id: string) =>
      Promise.resolve(
        id === 'p2'
          ? buildProduct({ id: 'p2', name: 'Teclado', priceClp: 5000 })
          : buildProduct({ id: 'p1', name: 'Mouse', priceClp: 1000 }),
      ),
    );

    const { result } = renderHook(() => useCartContext(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));
    await waitFor(() => expect(result.current.items).toHaveLength(2));
    await waitFor(() =>
      expect(result.current.items[0].product?.name).toBe('Mouse'),
    );

    expect(result.current.count).toBe(5);
    expect(result.current.totalClp).toBe(1000 * 2 + 5000 * 3);
    expect(api.getProduct).toHaveBeenCalledWith('p1');
    expect(api.getProduct).toHaveBeenCalledWith('p2');
  });

  it('deja product en undefined si el producto del ítem ya no existe', async () => {
    vi.mocked(api.getCart).mockResolvedValue(
      buildCart({
        items: [{ id: 'i1', productId: 'p-eliminado', quantity: 1 }],
      }),
    );
    vi.mocked(api.getProduct).mockRejectedValue(new Error('404'));

    const { result } = renderHook(() => useCartContext(), { wrapper });

    await waitFor(() => expect(result.current.items).toHaveLength(1));
    expect(result.current.items[0].product).toBeUndefined();
    expect(result.current.totalClp).toBe(0);
  });

  it('el drawer arranca cerrado y open/close/toggle controlan isOpen', async () => {
    const { result } = renderHook(() => useCartContext(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.isOpen).toBe(false);

    act(() => result.current.open());
    expect(result.current.isOpen).toBe(true);

    act(() => result.current.close());
    expect(result.current.isOpen).toBe(false);

    act(() => result.current.toggle());
    expect(result.current.isOpen).toBe(true);
  });

  it('add llama a addCartItem y refresca el carrito sin abrir el drawer', async () => {
    vi.mocked(api.addCartItem).mockResolvedValue({
      id: 'i1',
      productId: 'p1',
      quantity: 1,
    });
    const { result } = renderHook(() => useCartContext(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.add('p1');
    });

    expect(api.addCartItem).toHaveBeenCalledWith('p1', 1);
    expect(result.current.isOpen).toBe(false);
  });

  it('add acepta una cantidad explícita', async () => {
    const { result } = renderHook(() => useCartContext(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.add('p1', 3);
    });

    expect(api.addCartItem).toHaveBeenCalledWith('p1', 3);
  });

  it('setQty y remove delegan en la API de carrito', async () => {
    const { result } = renderHook(() => useCartContext(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.setQty('p1', 5);
    });
    expect(api.setCartItemQuantity).toHaveBeenCalledWith('p1', 5);

    await act(async () => {
      await result.current.remove('p1');
    });
    expect(api.removeCartItem).toHaveBeenCalledWith('p1');
  });
});
