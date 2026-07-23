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
  api: { getSession: vi.fn(), listCards: vi.fn() },
}));

import { io } from 'socket.io-client';

import { api } from '../lib/api-client';
import { useEnrollmentChannel } from './use-enrollment-channel';

describe('useEnrollmentChannel', () => {
  beforeEach(() => {
    Object.keys(handlers).forEach((key) => delete handlers[key]);
    mockSocket.on.mockClear();
    mockSocket.emit.mockClear();
    mockSocket.disconnect.mockClear();
    vi.mocked(io).mockClear();
    vi.mocked(api.getSession).mockReset().mockResolvedValue({ id: 'sess-1' });
  });

  it('no conecta cuando enabled es false', () => {
    renderHook(() => useEnrollmentChannel(false, vi.fn()));

    expect(io).not.toHaveBeenCalled();
  });

  it('obtiene la sesión y se une a la room de sesión', async () => {
    renderHook(() => useEnrollmentChannel(true, vi.fn()));

    await waitFor(() => {
      expect(mockSocket.emit).toHaveBeenCalledWith(
        WsJoinMessage.JoinSession,
        'sess-1',
      );
    });
  });

  it('invoca onEnrolled al recibir card.enrolled', () => {
    const onEnrolled = vi.fn();
    renderHook(() => useEnrollmentChannel(true, onEnrolled));

    const payload = {
      cardId: 'card-new',
      cardType: 'Visa',
      cardLast4: '4242',
      occurredAt: '',
    };
    act(() => {
      handlers[WsEvent.CardEnrolled](payload);
    });

    expect(onEnrolled).toHaveBeenCalledWith(payload);
  });

  it('al reconectar, re-emite el join de sesión', async () => {
    renderHook(() => useEnrollmentChannel(true, vi.fn()));

    await waitFor(() => {
      expect(mockSocket.emit).toHaveBeenCalledWith(
        WsJoinMessage.JoinSession,
        'sess-1',
      );
    });
    mockSocket.emit.mockClear();

    act(() => {
      handlers.reconnect();
    });

    expect(mockSocket.emit).toHaveBeenCalledWith(
      WsJoinMessage.JoinSession,
      'sess-1',
    );
  });

  it('se desconecta del socket al desmontar', () => {
    const { unmount } = renderHook(() => useEnrollmentChannel(true, vi.fn()));

    unmount();

    expect(mockSocket.disconnect).toHaveBeenCalledTimes(1);
  });

  it('usa NEXT_PUBLIC_API_URL como origen del socket cuando está definida', () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'http://localhost:3001');

    renderHook(() => useEnrollmentChannel(true, vi.fn()));

    expect(io).toHaveBeenCalledWith('http://localhost:3001', { path: '/ws' });

    vi.unstubAllEnvs();
  });
});
