'use client';

import { useLocale } from 'next-intl';

import { usePathname, useRouter } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';

export interface LocaleSwitcherProps {
  locales: readonly Locale[];
}

/** Alterna entre los locales soportados preservando la ruta actual. */
export function LocaleSwitcher({ locales }: LocaleSwitcherProps) {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <select
      aria-label="Locale"
      value={locale}
      onChange={(event) => {
        router.replace(pathname, { locale: event.target.value });
      }}
      className="cursor-pointer rounded border border-border bg-surface px-3 py-1.5 font-mono text-xs font-medium uppercase text-foreground transition-colors hover:border-primary focus:outline-none"
    >
      {locales.map((value) => (
        <option key={value} value={value}>
          {value.toUpperCase()}
        </option>
      ))}
    </select>
  );
}
