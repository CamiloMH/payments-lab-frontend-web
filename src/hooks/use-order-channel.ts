'use client';

import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

import { api } from '../lib/api-client';
import {
  WsEvent,
  WsJoinMessage,
  type OrderSettledPayload,
} from '../lib/ws-events';

const PENDING_PAYMENT_STATUS = 'pending_payment';

/**
 * Escucha por WebSocket la resolución de una orden (`order.settled`),
 * reemplazando el polling de `getOrder`. Se une a la room `order:{id}` y llama
 * a `onSettled` cuando la API empuja el evento. Ante una reconexión (red
 * inestable, sleep del navegador) hace un único `getOrder` de seguridad y
 * resuelve solo si la orden ya dejó `pending_payment`, cubriendo el evento que
 * pudo perderse mientras el socket estuvo caído.
 *
 * El callback se guarda en un ref para no reabrir el socket en cada render: la
 * conexión solo depende de `orderId`. Si `orderId` es `null` no conecta.
 */
export function useOrderChannel(
  orderId: string | null,
  onSettled: (payload: OrderSettledPayload) => void,
): void {
  const onSettledRef = useRef(onSettled);
  onSettledRef.current = onSettled;

  useEffect(() => {
    if (!orderId) return;

    const apiBase = process.env.NEXT_PUBLIC_API_URL;
    const socket = apiBase ? io(apiBase, { path: '/ws' }) : io({ path: '/ws' });
    socket.emit(WsJoinMessage.JoinOrder, orderId);

    socket.on(WsEvent.OrderSettled, (payload: OrderSettledPayload) => {
      onSettledRef.current(payload);
    });

    socket.on('reconnect', () => {
      api
        .getOrder(orderId)
        .then((order) => {
          if (order.status !== PENDING_PAYMENT_STATUS) {
            onSettledRef.current({
              orderId,
              status: order.status,
              occurredAt: '',
            });
          }
        })
        .catch(() => {});
    });

    return () => {
      socket.disconnect();
    };
  }, [orderId]);
}
