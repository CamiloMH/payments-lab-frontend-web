'use client';

import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/cn';

export interface NavLinkItem {
  href: string;
  label: string;
}

/**
 * Links de navegación con estado activo (pill resaltada) derivado del pathname
 * actual, sin prefijo de locale (lo resuelve la navegación de next-intl).
 */
export function NavLinks({ items }: { items: NavLinkItem[] }) {
  const pathname = usePathname();

  return (
    <nav className="flex items-center gap-0.5 text-sm">
      {items.map(({ href, label }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'rounded border border-transparent px-3 py-1.5 font-medium transition-colors duration-150',
              active
                ? 'border-border text-primary'
                : 'text-muted hover:text-foreground',
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
