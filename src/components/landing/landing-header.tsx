import { Github } from 'lucide-react';

import { LocaleSwitcher } from '@/components/layout/locale-switcher';
import { Logo } from '@/components/ui/logo';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { SITE } from '@/lib/site';

/**
 * Header minimalista de la landing: solo marca + link a GitHub + idioma.
 * A propósito NO incluye la navegación del sandbox (Store/Cart/Cards): la
 * landing tiene un único objetivo, llevar al visitante a "Entrar al sandbox".
 */
export function LandingHeader() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" aria-label="Payments" className="flex items-center">
          <Logo />
        </Link>
        <div className="flex items-center gap-3">
          <a
            href={SITE.webGithubUrl}
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-foreground sm:inline-flex"
          >
            <Github className="h-4 w-4" aria-hidden />
            GitHub
          </a>
          <LocaleSwitcher locales={routing.locales} />
        </div>
      </div>
    </header>
  );
}
