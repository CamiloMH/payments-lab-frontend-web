'use client';

import type { ReactNode } from 'react';

import { CartDrawer } from '@/components/cart/cart-drawer';
import { CartProvider } from '@/components/cart/cart-provider';

export interface SandboxShellProps {
  navbar: ReactNode;
  children: ReactNode;
}

/**
 * Envuelve el árbol del sandbox con el `CartProvider` global y monta el
 * `CartDrawer` una sola vez. Recibe `navbar`/`children` como props porque el
 * layout del sandbox es un Server Component y `CartProvider` necesita 'use client'.
 */
export function SandboxShell({ navbar, children }: SandboxShellProps) {
  return (
    <CartProvider>
      {navbar}
      {children}
      <CartDrawer />
    </CartProvider>
  );
}
