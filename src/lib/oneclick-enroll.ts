/**
 * Coordinación entre la pestaña original del checkout y el popup de inscripción
 * Oneclick. Cuando Transbank devuelve el popup a `/checkout?enroll=...` (tanto en
 * éxito como al presionar «volver»), el popup avisa a la pestaña original por
 * `postMessage` y se cierra, para que ésta deje de esperar la inscripción.
 */

/** Nombre del mensaje `postMessage` que el popup de retorno envía a `window.opener`. */
export const ONECLICK_ENROLL_RETURN_MESSAGE = 'oneclick-enroll-return';

/** Resultado de la inscripción, tal como lo informa el backend en el query `?enroll=`. */
export const OneclickEnrollStatus = {
  Success: 'success',
  Error: 'error',
} as const;
export type OneclickEnrollStatus =
  (typeof OneclickEnrollStatus)[keyof typeof OneclickEnrollStatus];

/** Mensaje que el popup de retorno postea a la pestaña original. */
export interface OneclickEnrollReturnMessage {
  type: typeof ONECLICK_ENROLL_RETURN_MESSAGE;
  status: OneclickEnrollStatus;
}

/** Normaliza el valor del query `?enroll=` a un estado (todo lo que no sea `success` cuenta como error). */
export function oneclickEnrollStatusFromQuery(
  value: string | null,
): OneclickEnrollStatus {
  return value === OneclickEnrollStatus.Success
    ? OneclickEnrollStatus.Success
    : OneclickEnrollStatus.Error;
}

/** Type guard: ¿es `data` un mensaje de retorno de inscripción bien formado? */
export function isOneclickEnrollReturnMessage(
  data: unknown,
): data is OneclickEnrollReturnMessage {
  return (
    typeof data === 'object' &&
    data !== null &&
    (data as { type?: unknown }).type === ONECLICK_ENROLL_RETURN_MESSAGE
  );
}
