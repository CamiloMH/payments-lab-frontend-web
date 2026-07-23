import { useLocale, useTranslations } from 'next-intl';

import type { PaymentTraceDto } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { paymentMethodMeta } from '@/lib/payment-method-meta';

export interface PaymentTraceLogProps {
  traces: PaymentTraceDto[];
}

/** Color del punto según el resultado de la traza: aprobado / rechazado / neutro (en curso). */
function dotClass(approved: boolean | null): string {
  if (approved === true) return 'bg-success';
  if (approved === false) return 'bg-danger';
  return 'bg-border-strong';
}

/**
 * Bitácora de trazabilidad de una orden: una fila por interacción con el PSP,
 * de la más antigua a la más reciente. Solo campos estructurados; nunca la respuesta cruda.
 */
export function PaymentTraceLog({ traces }: PaymentTraceLogProps) {
  const t = useTranslations('orders');
  const tType = useTranslations('paymentTraceType');
  const tSource = useTranslations('paymentTraceSource');
  const tRoot = useTranslations();
  const locale = useLocale();

  if (traces.length === 0) {
    return <p className="text-sm text-muted">{t('traceEmpty')}</p>;
  }

  return (
    <ul className="flex flex-col gap-2.5">
      {traces.map((trace) => {
        const { Icon, labelKey } = paymentMethodMeta(trace.provider);
        return (
          <li
            key={trace.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3.5"
          >
            <div className="flex items-center gap-2.5">
              <span
                className={cn(
                  'h-2.5 w-2.5 shrink-0 rounded-full',
                  dotClass(trace.approved),
                )}
                aria-hidden
              />
              <Icon className="h-4 w-4 shrink-0 text-muted" aria-hidden />
              <div>
                <p className="text-sm font-medium text-foreground">
                  {tType(trace.type as never)}
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {tRoot(labelKey as never)} · {tSource(trace.source as never)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs text-muted">
              {trace.cardLast4 && (
                <span className="tabular">•••• {trace.cardLast4}</span>
              )}
              {trace.responseCode && (
                <span className="tabular">{trace.responseCode}</span>
              )}
              <span className="tabular">
                {new Date(trace.createdAt).toLocaleString(locale)}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
