import { ArrowRight, ArrowUpRight, Check, Github } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { ArchitectureDiagram } from '@/components/landing/architecture-diagram';
import { LandingHeader } from '@/components/landing/landing-header';
import { RotatingProviders } from '@/components/landing/rotating-providers';
import { Badge } from '@/components/ui/badge';
import { GradientThumb } from '@/components/ui/gradient-thumb';
import { Link } from '@/i18n/navigation';
import { SITE } from '@/lib/site';

/** Barra de acento (color de marca) por método de pago. */
const METHOD_ACCENT: Record<string, string> = {
  webpay: '#ff5c5c',
  oneclick: '#c6ff3d',
  mercadoPago: '#3ddc97',
  stripe: '#635bff',
};

// Mercado Pago va al final por estar «Próximamente»; los adaptadores en vivo se muestran primero.
const METHODS = ['webpay', 'oneclick', 'stripe', 'mercadoPago'] as const;
/** Métodos aún no implementados: se muestran como "Próximamente" en vez de "adaptador en vivo". */
const COMING_SOON_METHODS: ReadonlySet<string> = new Set(['mercadoPago']);
/** Se empareja por índice con `preview.items` de los mensajes i18n; el orden debe coincidir. */
const PREVIEW_ITEM_IDS = ['sandbox-kit', 'webhook-relay', 'priority-support'];

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('landing');
  const previewItems = t.raw('preview.items') as {
    name: string;
    price: string;
  }[];

  return (
    <div className="flex min-h-screen flex-col">
      <LandingHeader />

      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-14 px-6 pb-24 pt-16 md:grid-cols-[1.1fr_0.9fr] md:pt-24">
          <div className="flex flex-col items-start gap-6">
            <h1 className="animate-rise font-display text-5xl font-bold leading-[1.05] tracking-tight text-foreground sm:text-6xl">
              {t('title')} <RotatingProviders />
            </h1>
            <p className="animate-rise max-w-lg text-lg leading-relaxed text-muted [animation-delay:120ms]">
              {t('subtitle')}
            </p>
            <div className="animate-rise mt-2 flex flex-wrap items-center gap-6 [animation-delay:180ms]">
              <Link
                href="/store"
                className="inline-flex h-12 items-center gap-2 rounded border-2 border-primary bg-primary px-6 text-sm font-semibold text-primary-foreground transition-[filter,transform] duration-150 hover:brightness-90 active:scale-[0.97]"
              >
                {t('cta.sandbox')}
                <ArrowRight
                  className="h-4 w-4 animate-arrow-nudge"
                  aria-hidden
                />
              </Link>
              <a
                href={SITE.webGithubUrl}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex items-center gap-1 text-sm font-medium text-muted transition-colors hover:text-foreground"
              >
                {t('cta.github')}
                <ArrowUpRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden
                />
              </a>
            </div>
          </div>

          <div className="relative hidden h-[420px] md:block" aria-hidden>
            <div className="absolute right-0 top-6 flex h-72 w-60 flex-col rounded border border-border bg-surface-2 p-6">
              <div className="h-4 w-16 rounded-sm bg-muted/20" />
              <div className="mt-4 h-9 w-full rounded-sm border border-border bg-surface" />
              <div className="mt-3 h-9 w-full rounded-sm border border-border bg-surface" />
            </div>
            <div className="absolute right-10 top-24 flex h-72 w-60 flex-col rounded border border-border bg-surface p-6">
              <span className="mb-4 grid h-8 w-8 place-items-center rounded border border-success/40 text-success">
                <Check className="h-4 w-4" />
              </span>
              <div className="space-y-3">
                <div className="h-2 w-full rounded-sm bg-muted/15" />
                <div className="h-2 w-full rounded-sm bg-muted/15" />
                <div className="h-2 w-1/2 rounded-sm bg-muted/15" />
              </div>
              <div className="mt-auto font-mono text-[10px] text-muted/60">
                ID: TXN_8842_CL_99
              </div>
            </div>
            <div className="absolute right-20 top-44 flex h-72 w-60 flex-col rounded border-2 border-primary/50 bg-surface p-6">
              <span className="mb-4 grid h-8 w-8 place-items-center rounded border border-primary/50 text-primary">
                <ArrowRight className="h-4 w-4" />
              </span>
              <div className="space-y-3">
                <div className="h-2 w-full rounded-sm bg-muted/15" />
                <div className="h-2 w-2/3 rounded-sm bg-muted/15" />
              </div>
              <div className="mt-auto flex items-center justify-between border-t border-border pt-5 font-mono text-xs">
                <span className="text-muted">TOTAL</span>
                <span className="font-bold text-foreground">$12.490</span>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-6 py-20">
            <div className="mb-12 flex items-end justify-between">
              <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {t('methods.title')}
              </h2>
              <span className="hidden font-mono text-xs uppercase tracking-[0.15em] text-muted sm:block">
                {t('methods.eyebrow')}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {METHODS.map((method) => {
                const comingSoon = COMING_SOON_METHODS.has(method);
                return (
                  <div
                    key={method}
                    className="flex flex-col justify-between rounded border border-border bg-surface p-7"
                  >
                    <div>
                      <div
                        className="mb-6 h-1 w-10"
                        style={{ backgroundColor: METHOD_ACCENT[method] }}
                        aria-hidden
                      />
                      <h3 className="mb-2 font-display text-xl font-bold tracking-tight text-foreground">
                        {t(`paymentMethodNames.${method}` as never)}
                      </h3>
                      <p className="text-sm leading-relaxed text-muted">
                        {t(`methods.${method}.flow` as never)}
                      </p>
                    </div>
                    {comingSoon ? (
                      <Badge tone="neutral" className="mt-6 w-fit">
                        {t('methods.tagSoon')}
                      </Badge>
                    ) : (
                      <Badge tone="primary" dot className="mt-6 w-fit">
                        {t('methods.tag')}
                      </Badge>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="border-t border-border bg-surface">
          <div className="mx-auto max-w-6xl px-6 py-20">
            <span className="font-mono text-xs font-medium uppercase tracking-[0.15em] text-primary">
              [ {t('preview.eyebrow')} ]
            </span>
            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  {t('preview.title')}
                </h2>
                <p className="mt-2 max-w-lg text-muted">
                  {t('preview.subtitle')}
                </p>
              </div>
              <Link
                href="/store"
                className="inline-flex h-11 shrink-0 items-center gap-2 rounded border-2 border-border-strong px-5 text-sm font-semibold text-foreground transition-colors duration-150 hover:border-primary hover:text-primary active:scale-[0.97]"
              >
                {t('preview.cta')}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {previewItems.map((item, index) => (
                <div
                  key={item.name}
                  className="overflow-hidden rounded border border-border bg-background"
                >
                  <GradientThumb
                    id={PREVIEW_ITEM_IDS[index]}
                    label={item.name}
                    className="aspect-square w-full"
                  />
                  <div className="flex flex-col gap-3 p-5">
                    <h3 className="font-medium text-foreground">{item.name}</h3>
                    <span className="tabular font-mono text-sm font-bold text-foreground">
                      {item.price}
                    </span>
                    <span className="pointer-events-none flex h-9 items-center justify-center rounded border-2 border-border-strong text-sm font-semibold text-muted">
                      {t('preview.addToCart')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-6 py-20">
            <span className="font-mono text-xs font-medium uppercase tracking-[0.15em] text-primary">
              [ {t('architecture.eyebrow')} ]
            </span>
            <h2 className="mb-12 mt-4 max-w-2xl font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {t('architecture.title')}
            </h2>
            <ArchitectureDiagram />
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-md font-mono text-xs text-muted">
            {t('footer.note')}
          </p>
          <div className="flex items-center gap-6 font-mono text-xs font-medium uppercase tracking-[0.1em] text-muted">
            <a
              href={SITE.webGithubUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              <Github className="h-3.5 w-3.5" aria-hidden />{' '}
              {t('footer.frontendRepo')}
            </a>
            <a
              href={SITE.apiGithubUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              <Github className="h-3.5 w-3.5" aria-hidden />{' '}
              {t('footer.backendRepo')}
            </a>
            <a
              href={SITE.portfolioUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-primary"
            >
              {t('footer.portfolio')}{' '}
              <ArrowUpRight className="h-3 w-3" aria-hidden />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
