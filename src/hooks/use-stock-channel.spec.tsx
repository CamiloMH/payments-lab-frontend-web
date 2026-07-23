import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { WsEvent } from '../lib/ws-events';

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
  api: { listProducts: vi.fn() },
}));

import { io } from 'socket.io-client';

import { api } from '../lib/api-client';
import type { ProductDto } from '../lib/api-client';
import { useStockChannel } from './use-stock-channel';

function buildProduct(overrides: Partial<ProductDto> = {}): ProductDto {
  return {
    id: 'p1',
    name: 'Mouse',
    description: 'x',
    priceClp: 9990,
    imageUrl: null,
    available: 10,
    ...overrides,
  };
}

describe('useStockChannel', () => {
  beforeEach(() => {
    Object.keys(handlers).forEach((key) => delete handlers[key]);
    mockSocket.on.mockClear();
    mockSocket.emit.mockClear();
    mockSocket.disconnect.mockClear();
    vi.mocked(io).mockClear();
    vi.mocked(api.listProducts).mockClear();
  });

  it('devuelve la lista inicial de productos', () => {
    const initial = [buildProduct()];
    const { result } = renderHook(() => useStockChannel(initial));

    expect(result.current).toEqual(initial);
  });

  it('se une a la room Store al montar', () => {
    renderHook(() => useStockChannel([buildProduct()]));

    expect(mockSocket.emit).toHaveBeenCalledWith('join:store');
  });

  it('actualiza el available del producto al recibir stock.changed', async () => {
    const initial = [buildProduct({ id: 'p1', available: 10 })];
    const { result } = renderHook(() => useStockChannel(initial));

    act(() => {
      handlers[WsEvent.StockChanged]({
        productId: 'p1',
        available: 7,
        occurredAt: new Date().toISOString(),
      });
    });

    await waitFor(() => {
      expect(result.current[0].available).toBe(7);
    });
  });

  it('ignora eventos de productos que no están en la lista actual', async () => {
    const initial = [buildProduct({ id: 'p1', available: 10 })];
    const { result } = renderHook(() => useStockChannel(initial));

    act(() => {
      handlers[WsEvent.StockChanged]({
        productId: 'otro',
        available: 1,
        occurredAt: new Date().toISOString(),
      });
    });

    expect(result.current).toEqual(initial);
  });

  it('al reconectar sin refetch, cae a la primera página del catálogo (fallback ante eventos perdidos)', async () => {
    const initial = [buildProduct({ id: 'p1', available: 10 })];
    const refreshed = [buildProduct({ id: 'p1', available: 3 })];
    vi.mocked(api.listProducts).mockResolvedValue({
      items: refreshed,
      total: 1,
      page: 1,
      pageSize: 12,
      totalPages: 1,
    });

    const { result } = renderHook(() => useStockChannel(initial));

    await act(async () => {
      await handlers.reconnect();
    });

    await waitFor(() => {
      expect(result.current).toEqual(refreshed);
    });
  });

  it('al reconectar con refetch, recarga con la página actual', async () => {
    const initial = [buildProduct({ id: 'p1', available: 10 })];
    const refreshed = [buildProduct({ id: 'p1', available: 5 })];
    const refetch = vi.fn().mockResolvedValue(refreshed);

    const { result } = renderHook(() => useStockChannel(initial, refetch));

    await act(async () => {
      await handlers.reconnect();
    });

    await waitFor(() => {
      expect(result.current).toEqual(refreshed);
    });
    expect(refetch).toHaveBeenCalledTimes(1);
    expect(api.listProducts).not.toHaveBeenCalled();
  });

  it('se desconecta del socket al desmontar', () => {
    const { unmount } = renderHook(() => useStockChannel([buildProduct()]));

    unmount();

    expect(mockSocket.disconnect).toHaveBeenCalledTimes(1);
  });

  it('usa NEXT_PUBLIC_API_URL como origen del socket cuando está definida', () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'http://localhost:3001');

    renderHook(() => useStockChannel([buildProduct()]));

    expect(io).toHaveBeenCalledWith('http://localhost:3001', { path: '/ws' });

    vi.unstubAllEnvs();
  });
});
