/** Formatea un monto en pesos chilenos sin decimales (ej. 19990 → "$19.990"). */
export function formatClp(amountClp: number, locale: string): string {
  return new Intl.NumberFormat(locale === 'en' ? 'en-CL' : 'es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
  }).format(amountClp);
}

/** Agrupa el número de orden en bloques de 4 para leerlo y dictarlo mejor (ej. "482910556378" → "4829 1055 6378"). */
export function formatOrderNumber(orderNumber: string): string {
  return orderNumber.replace(/(.{4})(?=.)/g, '$1 ');
}
