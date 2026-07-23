/**
 * Genera gradientes deterministas a partir de un identificador, para usarlos
 * como placeholder de imagen de producto: cada producto obtiene siempre el
 * mismo gradiente (estable entre renders) sin depender de una imagen real.
 */

/** Hash entero no negativo de un string (variante de djb2/31). Determinista. */
export function hashString(input: string): number {
  let hash = 0;
  for (let index = 0; index < input.length; index += 1) {
    hash = (hash * 31 + input.charCodeAt(index)) | 0;
  }
  return Math.abs(hash);
}

/**
 * Deriva un `linear-gradient` en espacio OKLCH (luminosidad/croma fijos, matiz
 * variable) para que todos los placeholders compartan la misma "familia" visual
 * y se vean bien en tema claro y oscuro.
 */
export function gradientFromId(id: string): string {
  const hash = hashString(id);
  const hue1 = hash % 360;
  const hue2 = (hue1 + 40 + (hash % 60)) % 360;
  return `linear-gradient(135deg, oklch(0.72 0.15 ${hue1}), oklch(0.6 0.16 ${hue2}))`;
}
