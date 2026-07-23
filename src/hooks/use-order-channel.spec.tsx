import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { WsEvent, WsJoinMessage } from '../lib/ws-events';

const handlers: Record<string, (...args: unknown[]) => void> = {};
const mockSocket = {
  on: vi.fn((event: string, cb: (...args: unknown[]) => void) => {
    handlers[event] = cb;
  }),
  emit: vi.fn(),
  disconnect: vi.fn(),
};

vi.mock('socket.io-client', () => ({
  io: vi.fn(() => mockSocket),
}));

vi.mock('../lib/api-client', () => ({
  api: { getOrder: vi.fn() },
}));

import { io } from 'socket.io-client';

import { api, type OrderDto } from '../lib/api-client';
import { useOrderChannel } from './use-order-channel';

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

describe('useOrderChannel', () => {
  beforeEach(() => {
    Object.keys(handlers).forEach((key) => delete handlers[key]);
    mockSocket.on.mockClear();
    mockSocket.emit.mockClear();
    mockSocket.disconnect.mockClear();
    vi.mocked(io).mockClear();
    vi.mocked(api.getOrder).mockReset();
  });

  it('no conecta cuando orderId es null', () => {
    renderHook(() => useOrderChannel(null, vi.fn()));

    expect(io).not.toHaveBeenCalled();
  });

  it('se une a la room de la orden al montar', () => {
    renderHook(() => useOrderChannel('order-1', vi.fn()));

    expect(mockSocket.emit).toHaveBeenCalledWith(
      WsJoinMessage.JoinOrder,
      'order-1',
    );
  });

  it('invoca onSettled al recibir order.settled', () => {
    const onSettled = vi.fn();
    renderHook(() => useOrderChannel('order-1', onSettled));

    const payload = {
      orderId: 'order-1',
      status: 'paid',
      occurredAt: new Date().toISOString(),
    };
    act(() => {
      handlers[WsEvent.OrderSettled](payload);
    });

    expect(onSettled).toHaveBeenCalledWith(payload);
  });

  it('al reconectar, resuelve si la orden ya dejó pending_payment (red de seguridad)', async () => {
    const onSettled = vi.fn();
    vi.mocked(api.getOrder).mockResolvedValue(buildOrder({ status: 'paid' }));
    renderHook(() => useOrderChannel('order-1', onSettled));

    await act(async () => {
      await handlers.reconnect();
    });

    await waitFor(() => {
      expect(onSettled).toHaveBeenCalledWith(
        expect.objectContaining({ orderId: 'order-1', status: 'paid' }),
      );
    });
  });

  it('al reconectar, no resuelve si la orden sigue pending_payment', async () => {
    const onSettled = vi.fn();
    vi.mocked(api.getOrder).mockResolvedValue(
      buildOrder({ status: 'pending_payment' }),
    );
    renderHook(() => useOrderChannel('order-1', onSettled));

    await act(async () => {
      await handlers.reconnect();
    });

    expect(onSettled).not.toHaveBeenCalled();
  });

  it('se desconecta del socket al desmontar', () => {
    const { unmount } = renderHook(() => useOrderChannel('order-1', vi.fn()));

    unmount();

    expect(mockSocket.disconnect).toHaveBeenCalledTimes(1);
  });

  it('usa NEXT_PUBLIC_API_URL como origen del socket cuando está definida', () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'http://localhost:3001');

    renderHook(() => useOrderChannel('order-1', vi.fn()));

    expect(io).toHaveBeenCalledWith('http://localhost:3001', { path: '/ws' });

    vi.unstubAllEnvs();
  });
});
