'use client';

import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

import { api } from '../lib/api-client';
import {
  WsEvent,
  WsJoinMessage,
  type CardEnrolledPayload,
} from '../lib/ws-events';

/**
 * Escucha por WebSocket la inscripción de una tarjeta Oneclick
 * (`card.enrolled`), reemplazando el polling de `listCards`. La cookie de
 * sesión es httpOnly, así que primero resuelve el id de sesión con
 * `getSession()` y luego se une a la room `session:{id}`. Cuando la API empuja
 * el evento, llama a `onEnrolled`. Ante una reconexión re-emite el join para
 * volver a la room. Si `enabled` es `false` no conecta.
 *
 * El callback se guarda en un ref para no reabrir el socket en cada render: la
 * conexión solo depende de `enabled`.
 */
export function useEnrollmentChannel(
  enabled: boolean,
  onEnrolled: (payload: CardEnrolledPayload) => void,
): void {
  const onEnrolledRef = useRef(onEnrolled);
  onEnrolledRef.current = onEnrolled;

  useEffect(() => {
    if (!enabled) return;

    const apiBase = process.env.NEXT_PUBLIC_API_URL;
    const socket = apiBase ? io(apiBase, { path: '/ws' }) : io({ path: '/ws' });

    let sessionId: string | null = null;

    socket.on(WsEvent.CardEnrolled, (payload: CardEnrolledPayload) => {
      onEnrolledRef.current(payload);
    });

    socket.on('reconnect', () => {
      if (sessionId) socket.emit(WsJoinMessage.JoinSession, sessionId);
    });

    api
      .getSession()
      .then(({ id }) => {
        sessionId = id;
        socket.emit(WsJoinMessage.JoinSession, id);
      })
      .catch(() => {});

    return () => {
      socket.disconnect();
    };
  }, [enabled]);
}
