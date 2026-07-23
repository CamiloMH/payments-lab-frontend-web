import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { PaymentTraceDto } from '@/lib/api-client';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'es',
}));

import { PaymentTraceLog } from './payment-trace-log';

function buildTrace(overrides: Partial<PaymentTraceDto> = {}): PaymentTraceDto {
  return {
    id: 'trace-1',
    provider: 'stripe',
    type: 'confirmed',
    source: 'initiation',
    approved: true,
    attemptStatus: 'approved',
    responseCode: null,
    cardLast4: null,
    createdAt: '2026-07-22T18:35:57.000Z',
    ...overrides,
  };
}

describe('PaymentTraceLog', () => {
  it('muestra el vacío cuando no hay trazas', () => {
    render(<PaymentTraceLog traces={[]} />);

    expect(screen.getByText('traceEmpty')).toBeInTheDocument();
  });

  it('renderiza una fila por traza con tipo y fuente', () => {
    render(
      <PaymentTraceLog
        traces={[buildTrace(), buildTrace({ id: 'trace-2', type: 'refunded' })]}
      />,
    );

    expect(screen.getByText('confirmed')).toBeInTheDocument();
    expect(screen.getByText('refunded')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('muestra los últimos 4 dígitos y el código de respuesta cuando existen', () => {
    render(
      <PaymentTraceLog
        traces={[buildTrace({ cardLast4: '4242', responseCode: '00' })]}
      />,
    );

    expect(screen.getByText('•••• 4242')).toBeInTheDocument();
    expect(screen.getByText('00')).toBeInTheDocument();
  });

  it('el punto refleja aprobado (success), rechazado (danger) y en curso (neutro)', () => {
    const { container: approved } = render(
      <PaymentTraceLog traces={[buildTrace({ approved: true })]} />,
    );
    expect(approved.querySelector('.bg-success')).not.toBeNull();

    const { container: rejected } = render(
      <PaymentTraceLog traces={[buildTrace({ approved: false })]} />,
    );
    expect(rejected.querySelector('.bg-danger')).not.toBeNull();

    const { container: pending } = render(
      <PaymentTraceLog traces={[buildTrace({ approved: null })]} />,
    );
    expect(pending.querySelector('.bg-border-strong')).not.toBeNull();
  });
});
