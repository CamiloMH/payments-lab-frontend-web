import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactElement } from 'react';
import { describe, expect, it } from 'vitest';

import type { OrderEventDto } from '@/lib/api-client';

import { OrderTimeline } from './order-timeline';

const messages = {
  orders: {
    timelineEmpty: 'Sin eventos registrados.',
    events: {
      order_created: 'Orden creada',
      order_paid: 'Orden pagada',
    },
  },
};

function renderWithIntl(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="es" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

function buildEvent(overrides: Partial<OrderEventDto> = {}): OrderEventDto {
  return {
    id: 'event-1',
    type: 'order_created',
    fromStatus: null,
    toStatus: 'pending_payment',
    provider: null,
    attemptId: null,
    detail: null,
    createdAt: new Date('2026-01-01T12:00:00Z').toISOString(),
    ...overrides,
  };
}

describe('OrderTimeline', () => {
  it('muestra el mensaje de vacío cuando no hay eventos', () => {
    renderWithIntl(<OrderTimeline events={[]} />);

    expect(screen.getByText('Sin eventos registrados.')).toBeInTheDocument();
  });

  it('renderiza un ítem por evento, con la etiqueta traducida por tipo', () => {
    renderWithIntl(
      <OrderTimeline
        events={[
          buildEvent({ id: 'e1', type: 'order_created' }),
          buildEvent({ id: 'e2', type: 'order_paid' }),
        ]}
      />,
    );

    expect(screen.getByText('Orden creada')).toBeInTheDocument();
    expect(screen.getByText('Orden pagada')).toBeInTheDocument();
  });

  it('conserva el orden recibido (más antiguo primero)', () => {
    renderWithIntl(
      <OrderTimeline
        events={[
          buildEvent({ id: 'e1', type: 'order_created' }),
          buildEvent({ id: 'e2', type: 'order_paid' }),
        ]}
      />,
    );

    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Orden creada');
    expect(items[1]).toHaveTextContent('Orden pagada');
  });
});
