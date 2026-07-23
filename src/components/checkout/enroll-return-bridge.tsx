'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

import {
  ONECLICK_ENROLL_RETURN_MESSAGE,
  oneclickEnrollStatusFromQuery,
} from '@/lib/oneclick-enroll';

/**
 * Puente del popup de inscripción Oneclick. Cuando Transbank devuelve el popup a
 * `/checkout?enroll=...`, este componente (que corre dentro del popup) avisa a la
 * pestaña original con el resultado y cierra el popup. Así la pestaña original
 * deja de mostrar «Completa la inscripción…» aunque el usuario haya cancelado.
 * No renderiza nada; si la página no se abrió como popup, no hace nada.
 */
export function EnrollReturnBridge() {
  const params = useSearchParams();
  const enroll = params.get('enroll');

  useEffect(() => {
    if (!enroll) return;
    const opener = window.opener as Window | null;
    if (!opener || opener === window) return;

    opener.postMessage(
      {
        type: ONECLICK_ENROLL_RETURN_MESSAGE,
        status: oneclickEnrollStatusFromQuery(enroll),
      },
      window.location.origin,
    );
    window.close();
  }, [enroll]);

  return null;
}
