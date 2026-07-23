'use client';

import { useEffect, useState } from 'react';

/** Proveedores que rotan en el título del hero. Son marcas propias, no se traducen. */
const PROVIDERS = ['Oneclick', 'Webpay', 'Stripe'] as const;

/** Milisegundos que cada proveedor permanece visible antes de cambiar al siguiente. */
const ROTATE_MS = 2200;

/**
 * Palabra final del título del hero que cicla entre los proveedores de pago en
 * bucle, con una animación de entrada en cada cambio. El `key` que cambia con el
 * índice fuerza el remonte del `<span>`, así la animación se reproduce de nuevo.
 */
export function RotatingProviders() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setIndex((current) => (current + 1) % PROVIDERS.length);
    }, ROTATE_MS);
    return () => window.clearInterval(id);
  }, []);

  return (
    <span
      key={index}
      className="animate-word-in inline-block whitespace-nowrap text-primary"
      aria-live="polite"
    >
      {PROVIDERS[index]}
    </span>
  );
}
