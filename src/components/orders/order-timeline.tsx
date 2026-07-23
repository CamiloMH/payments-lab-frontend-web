import { useLocale, useTranslations } from 'next-intl';

import type { OrderEventDto } from '@/lib/api-client';

export interface OrderTimelineProps {
  events: OrderEventDto[];
}

/** Historial vertical de una orden (audit log): un punto por evento, del más antiguo al más reciente. */
export function OrderTimeline({ events }: OrderTimelineProps) {
  const t = useTranslations('orders');
  const tEvents = useTranslations('orders.events');
  const locale = useLocale();

  if (events.length === 0) {
    return <p className="text-sm text-muted">{t('timelineEmpty')}</p>;
  }

  return (
    <ol className="flex flex-col">
      {events.map((event, index) => (
        <li key={event.id} className="relative flex gap-4 pb-6 last:pb-0">
          {index < events.length - 1 && (
            <span
              className="absolute left-[7px] top-4 h-full w-px bg-border"
              aria-hidden
            />
          )}
          <span
            className="relative z-10 mt-1 h-3.5 w-3.5 shrink-0 rounded-full border-2 border-primary bg-surface"
            aria-hidden
          />
          <div>
            <p className="font-medium text-foreground">
              {tEvents(event.type as never)}
            </p>
            <p className="tabular mt-0.5 text-xs text-muted">
              {new Date(event.createdAt).toLocaleString(locale)}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
