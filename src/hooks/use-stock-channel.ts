'use client';

import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

import { api, type ProductDto } from '../lib/api-client';
import { WsEvent, type StockChangedPayload } from '../lib/ws-events';

/**
 * Mantiene la lista de productos sincronizada en vivo vía WebSocket. Al
 * reconectar (red inestable, sleep del navegador) refresca los productos desde
 * la API mediante `refetch`, ya que los eventos emitidos mientras estuvo
 * desconectado se perdieron.
 *
 * @param initialProducts Lista inicial (SSR o primer fetch client-side).
 * @param refetch Recarga que devuelve los productos de la página ACTUAL; el
 *   listener de reconexión usa siempre la última versión pasada. Si se omite,
 *   cae a la primera página del catálogo.
 */
export function useStockChannel(
  initialProducts: ProductDto[],
  refetch?: () => Promise<ProductDto[]>,
): ProductDto[] {
  const [products, setProducts] = useState(initialProducts);
  // El listener de `reconnect` se monta una sola vez; el ref garantiza que
  // siempre invoque el `refetch` de la página vigente, no el capturado al montar.
  const refetchRef = useRef(refetch);

  useEffect(() => {
    refetchRef.current = refetch;
  }, [refetch]);

  useEffect(() => {
    setProducts(initialProducts);
  }, [initialProducts]);

  useEffect(() => {
    const apiBase = process.env.NEXT_PUBLIC_API_URL;
    const socket = apiBase ? io(apiBase, { path: '/ws' }) : io({ path: '/ws' });
    socket.emit('join:store');

    socket.on(WsEvent.StockChanged, (payload: StockChangedPayload) => {
      setProducts((prev) =>
        prev.map((product) =>
          product.id === payload.productId
            ? { ...product, available: payload.available }
            : product,
        ),
      );
    });

    socket.on('reconnect', () => {
      const reload =
        refetchRef.current ??
        (() => api.listProducts().then((result) => result.items));
      reload()
        .then(setProducts)
        .catch(() => {});
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  return products;
}
