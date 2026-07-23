import { getTranslations } from 'next-intl/server';

/** Capas Ports & Adapters del backend como un grid bordeado con numeración mono. */
export async function ArchitectureDiagram() {
  const t = await getTranslations('landing.architecture');

  const layers = [
    { title: t('layers.checkout.title'), body: t('layers.checkout.body') },
    { title: t('layers.port.title'), body: t('layers.port.body') },
    { title: t('layers.adapters.title'), body: t('layers.adapters.body') },
  ];

  return (
    <div className="grid overflow-hidden rounded-2xl border border-border md:grid-cols-3">
      {layers.map((layer, index) => (
        <div
          key={layer.title}
          className="group border-b border-border p-8 transition-colors last:border-b-0 hover:bg-surface-2 md:border-b-0 md:border-r md:last:border-r-0"
        >
          <div className="mb-6 font-mono text-sm font-bold text-primary">
            {String(index + 1).padStart(2, '0')}
          </div>
          <h3 className="mb-3 text-lg font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary">
            {layer.title}
          </h3>
          <p className="text-sm leading-relaxed text-muted">{layer.body}</p>
        </div>
      ))}
    </div>
  );
}
