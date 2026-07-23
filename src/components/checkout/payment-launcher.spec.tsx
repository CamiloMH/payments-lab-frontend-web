import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api-client', () => ({
  api: { getOrder: vi.fn() },
}));

// Mock del canal WS: capturamos el callback que el launcher registra para
// simular el push `order.settled` sin abrir un socket real.
const { orderChannelMock } = vi.hoisted(() => ({ orderChannelMock: vi.fn() }));
vi.mock('@/hooks/use-order-channel', () => ({
  useOrderChannel: orderChannelMock,
}));

import {
  api,
  type OrderDto,
  type PaymentInitiationDto,
} from '@/lib/api-client';

import { PaymentLauncher } from './payment-launcher';

const messages = {
  checkout: {
    waitingConfirmation: 'Esperando confirmación del pago…',
    popupBlocked: 'No pudimos abrir la pestaña automáticamente.',
    openManually: 'Abrir manualmente',
  },
};

function renderWithIntl(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="es" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

function buildOrder(overrides: Partial<OrderDto> = {}): OrderDto {
  return {
    id: 'order-1',
    status: 'pending_payment',
    totalClp: 9990,
    expiresAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    items: [],
    ...overrides,
  };
}

function buildFakePopup(): Window {
  return { location: { href: '' }, closed: false } as unknown as Window;
}

describe('PaymentLauncher', () => {
  beforeEach(() => {
    vi.mocked(api.getOrder).mockReset();
    orderChannelMock.mockReset();
  });

  it('none: resuelve de inmediato consultando la orden, sin lanzar nada', async () => {
    const onSettled = vi.fn();
    const order = buildOrder({ status: 'paid' });
    vi.mocked(api.getOrder).mockResolvedValue(order);
    const initiation: PaymentInitiationDto = { kind: 'none' };

    renderWithIntl(
      <PaymentLauncher
        initiation={initiation}
        orderId="order-1"
        popup={null}
        onSettled={onSettled}
      />,
    );

    await waitFor(() => expect(onSettled).toHaveBeenCalledWith(order));
    // Cobro directo: no se abre canal WS (orderId nulo).
    expect(orderChannelMock).toHaveBeenCalledWith(null, expect.any(Function));
  });

  it('url: navega la pestaña pre-abierta a la URL del PSP', () => {
    const popup = buildFakePopup();
    const initiation: PaymentInitiationDto = {
      kind: 'url',
      url: 'https://psp.test/checkout/pay',
    };
    vi.mocked(api.getOrder).mockResolvedValue(buildOrder());

    renderWithIntl(
      <PaymentLauncher
        initiation={initiation}
        orderId="order-1"
        popup={popup}
        onSettled={vi.fn()}
      />,
    );

    expect(popup.location.href).toBe('https://psp.test/checkout/pay');
  });

  it('form_post: renderiza y envía un form apuntando a la pestaña pre-abierta', () => {
    const popup = buildFakePopup();
    const submitSpy = vi.fn();
    HTMLFormElement.prototype.submit = submitSpy;
    const initiation: PaymentInitiationDto = {
      kind: 'form_post',
      url: 'https://webpay3gint.transbank.cl/webpayserver/initTransaction',
      fields: { token_ws: 'tok-123' },
    };
    vi.mocked(api.getOrder).mockResolvedValue(buildOrder());

    renderWithIntl(
      <PaymentLauncher
        initiation={initiation}
        orderId="order-1"
        popup={popup}
        onSettled={vi.fn()}
      />,
    );

    const form = document.querySelector('form') as HTMLFormElement;
    expect(form.action).toBe(initiation.url);
    expect(form.target).toBe('payment-launcher');
    const input = form.querySelector(
      'input[name="token_ws"]',
    ) as HTMLInputElement;
    expect(input.value).toBe('tok-123');
    expect(submitSpy).toHaveBeenCalledTimes(1);
  });

  it('al recibir el push order.settled por WebSocket, consulta la orden y resuelve', async () => {
    const onSettled = vi.fn();
    const order = buildOrder({ status: 'paid' });
    vi.mocked(api.getOrder).mockResolvedValue(order);
    const initiation: PaymentInitiationDto = {
      kind: 'url',
      url: 'https://psp.test/checkout/pay',
    };

    // Capturamos el callback que el launcher pasa a useOrderChannel.
    let settleCallback: (() => void) | undefined;
    orderChannelMock.mockImplementation(
      (_orderId: string | null, cb: () => void) => {
        settleCallback = cb;
      },
    );

    renderWithIntl(
      <PaymentLauncher
        initiation={initiation}
        orderId="order-1"
        popup={buildFakePopup()}
        onSettled={onSettled}
      />,
    );

    expect(orderChannelMock).toHaveBeenCalledWith(
      'order-1',
      expect.any(Function),
    );
    expect(onSettled).not.toHaveBeenCalled();

    // Simula el evento WS.
    settleCallback?.();
    await waitFor(() => expect(onSettled).toHaveBeenCalledWith(order));
  });

  it('muestra el mensaje de espera cuando la pestaña se abrió', () => {
    const initiation: PaymentInitiationDto = {
      kind: 'url',
      url: 'https://psp.test/checkout/pay',
    };
    vi.mocked(api.getOrder).mockResolvedValue(buildOrder());

    renderWithIntl(
      <PaymentLauncher
        initiation={initiation}
        orderId="order-1"
        popup={buildFakePopup()}
        onSettled={vi.fn()}
      />,
    );

    expect(
      screen.getByText('Esperando confirmación del pago…'),
    ).toBeInTheDocument();
  });

  it('cuando el popup fue bloqueado, muestra el aviso y un botón para abrir manualmente', async () => {
    const initiation: PaymentInitiationDto = {
      kind: 'url',
      url: 'https://psp.test/checkout/pay',
    };
    vi.mocked(api.getOrder).mockResolvedValue(buildOrder());
    const openSpy = vi.fn();
    vi.stubGlobal('open', openSpy);

    renderWithIntl(
      <PaymentLauncher
        initiation={initiation}
        orderId="order-1"
        popup={null}
        onSettled={vi.fn()}
      />,
    );

    expect(
      screen.getByText('No pudimos abrir la pestaña automáticamente.'),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByText('Abrir manualmente'));
    expect(openSpy).toHaveBeenCalledWith(
      'https://psp.test/checkout/pay',
      'payment-launcher',
    );

    vi.unstubAllGlobals();
  });
});
