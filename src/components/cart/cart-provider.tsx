'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { useCart } from '@/hooks/use-cart';
import { api, type ProductDto } from '@/lib/api-client';

/** Ítem del carrito unido al catálogo (nombre/precio/imagen); `product` es `undefined` si el producto ya no existe. */
export interface CartItemWithProduct {
  id: string;
  productId: string;
  quantity: number;
  product: ProductDto | undefined;
}

/** Contrato expuesto por `useCartContext`: estado derivado del carrito y las acciones para mutarlo. */
export interface CartContextValue {
  items: CartItemWithProduct[];
  count: number;
  totalClp: number;
  loading: boolean;
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
  add: (productId: string, quantity?: number) => Promise<void>;
  setQty: (productId: string, quantity: number) => Promise<void>;
  remove: (productId: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

/**
 * Estado global del carrito: une el carrito server-side (`useCart`) con el
 * catálogo (nombre/precio/imagen por producto) y el estado abierto/cerrado
 * del drawer, para que la navbar, las tarjetas de producto y el propio
 * drawer compartan una sola fuente de verdad.
 */
export function CartProvider({ children }: { children: ReactNode }) {
  const { cart, loading, addItem, setItemQuantity, removeItem, refresh } =
    useCart();
  const [productById, setProductById] = useState<Map<string, ProductDto>>(
    new Map(),
  );
  const [isOpen, setIsOpen] = useState(false);

  // Clave estable con los ids de los productos del carrito (ordenada) para el efecto.
  const itemIdsKey = (cart?.items ?? [])
    .map((item) => item.productId)
    .sort()
    .join(',');

  // Resuelve los productos del carrito POR id (nombre/precio/imagen). Antes se
  // traía el catálogo completo, pero con la API paginada eso solo vería la
  // primera página: los ítems que cayeran en otra página quedarían sin datos.
  useEffect(() => {
    const ids = itemIdsKey ? itemIdsKey.split(',') : [];
    if (ids.length === 0) {
      setProductById(new Map());
      return;
    }
    let cancelled = false;
    Promise.all(
      ids.map((id) =>
        api
          .getProduct(id)
          .then((product) => [id, product] as const)
          .catch(() => null),
      ),
    ).then((entries) => {
      if (cancelled) return;
      setProductById(
        new Map(
          entries.filter(
            (entry): entry is readonly [string, ProductDto] => entry !== null,
          ),
        ),
      );
    });
    return () => {
      cancelled = true;
    };
  }, [itemIdsKey]);

  const items = useMemo<CartItemWithProduct[]>(
    () =>
      (cart?.items ?? []).map((item) => ({
        ...item,
        product: productById.get(item.productId),
      })),
    [cart, productById],
  );

  const count = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );
  const totalClp = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + (item.product?.priceClp ?? 0) * item.quantity,
        0,
      ),
    [items],
  );

  const add = useCallback(
    async (productId: string, quantity = 1) => {
      await addItem(productId, quantity);
    },
    [addItem],
  );

  const value: CartContextValue = {
    items,
    count,
    totalClp,
    loading,
    isOpen,
    open: () => setIsOpen(true),
    close: () => setIsOpen(false),
    toggle: () => setIsOpen((prev) => !prev),
    add,
    setQty: setItemQuantity,
    remove: removeItem,
    refresh,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

/** Acceso al carrito global. Lanza si se usa fuera de `<CartProvider>` (error de integración, no un estado esperado en runtime). */
export function useCartContext(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCartContext debe usarse dentro de <CartProvider>');
  }
  return ctx;
}
