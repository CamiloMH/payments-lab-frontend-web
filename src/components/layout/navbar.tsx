import { getTranslations } from 'next-intl/server';

import { CartButton } from '@/components/cart/cart-button';
import { Badge } from '@/components/ui/badge';
import { Logo } from '@/components/ui/logo';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';

import { LocaleSwitcher } from './locale-switcher';
import { NavLinks } from './nav-links';

/** Barra superior del sandbox: opaca, borde hairline, sin blur. Nav completa + badge SANDBOX + carrito. */
export async function Navbar() {
  const t = await getTranslations('nav');

  const items = [
    { href: '/store', label: t('store') },
    { href: '/orders', label: t('orders') },
    { href: '/how-to-test', label: t('howToTest') },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <Logo />
          <Badge tone="primary" className="hidden sm:inline-flex">
            {t('sandboxTag')}
          </Badge>
        </Link>

        <div className="flex items-center gap-1 sm:gap-2">
          <div className="hidden md:block">
            <NavLinks items={items} />
          </div>
          <span
            className="mx-1 hidden h-5 w-px bg-border md:block"
            aria-hidden
          />
          <CartButton />
          <LocaleSwitcher locales={routing.locales} />
        </div>
      </div>

      {/* Navegación compacta para móvil (bajo el logo). */}
      <div className="mx-auto max-w-6xl px-6 pb-2 md:hidden">
        <NavLinks items={items} />
      </div>
    </header>
  );
}
