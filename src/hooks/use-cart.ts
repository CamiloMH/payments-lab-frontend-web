'use client';

import { useCallback, useEffect, useState } from 'react';

import { api, type CartDto } from '../lib/api-client';

export interface UseCartResult {
  cart: CartDto | null;
  loading: boolean;
  addItem: (productId: string, quantity: number) => Promise<void>;
  setItemQuantity: (productId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  refresh: () => Promise<void>;
}

/** Carrito server-side de la sesión: carga inicial + mutaciones que refrescan el estado tras cada cambio. */
export function useCart(): UseCartResult {
  const [cart, setCart] = useState<CartDto | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const fresh = await api.getCart();
    setCart(fresh);
  }, []);

  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, [refresh]);

  const addItem = useCallback(
    async (productId: string, quantity: number) => {
      await api.addCartItem(productId, quantity);
      await refresh();
    },
    [refresh],
  );

  const setItemQuantity = useCallback(
    async (productId: string, quantity: number) => {
      await api.setCartItemQuantity(productId, quantity);
      await refresh();
    },
    [refresh],
  );

  const removeItem = useCallback(
    async (productId: string) => {
      await api.removeCartItem(productId);
      await refresh();
    },
    [refresh],
  );

  return { cart, loading, addItem, setItemQuantity, removeItem, refresh };
}
