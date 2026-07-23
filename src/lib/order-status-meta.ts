import {
  Ban,
  CheckCircle2,
  Clock,
  HelpCircle,
  RotateCcw,
  XCircle,
  type LucideIcon,
} from 'lucide-react';

import type { StatusTone } from '@/components/ui/status-hero';

/** Presentación (tono + icono) por estado de orden; compartida entre el resultado de checkout y el detalle de orden. */
export const ORDER_STATUS_META: Record<
  string,
  { tone: StatusTone; Icon: LucideIcon }
> = {
  paid: { tone: 'success', Icon: CheckCircle2 },
  payment_failed: { tone: 'danger', Icon: XCircle },
  pending_payment: { tone: 'primary', Icon: Clock },
  expired: { tone: 'warning', Icon: Clock },
  cancelled: { tone: 'neutral', Icon: Ban },
  refunded: { tone: 'neutral', Icon: RotateCcw },
};

export const ORDER_STATUS_FALLBACK_META = {
  tone: 'neutral',
  Icon: HelpCircle,
} as const;
