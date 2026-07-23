import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { api, ApiError } from './api-client';

function buildResponse(
  overrides: Partial<Response> & {
    jsonBody?: unknown;
    jsonRejects?: boolean;
    textBody?: string;
  },
): Response {
  const { jsonBody, jsonRejects, textBody, ...rest } = overrides;
  const body =
    textBody !== undefined
      ? textBody
      : jsonBody !== undefined
        ? JSON.stringify(jsonBody)
        : '';
  return {
    ok: true,
    status: 200,
    statusText: 'OK',
    json: jsonRejects
      ? vi.fn().mockRejectedValue(new Error('invalid json'))
      : vi.fn().mockResolvedValue(jsonBody),
    text: vi.fn().mockResolvedValue(body),
    ...rest,
  } as unknown as Response;
}

describe('api-client', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('devuelve el JSON parseado cuando la respuesta es ok', async () => {
    const page = {
      items: [{ id: 'p1' }],
      total: 1,
      page: 1,
      pageSize: 12,
      totalPages: 1,
    };
    fetchMock.mockResolvedValue(
      buildResponse({ ok: true, status: 200, jsonBody: page }),
    );

    const result = await api.listProducts();

    expect(result).toEqual(page);
  });

  it('envía siempre credentials include y el header Content-Type, contra la URL relativa /api/v1/...', async () => {
    fetchMock.mockResolvedValue(
      buildResponse({
        ok: true,
        status: 200,
        jsonBody: { items: [], total: 0, page: 1, pageSize: 12, totalPages: 0 },
      }),
    );

    await api.listProducts();

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/products?page=1&pageSize=12',
      expect.objectContaining({
        credentials: 'include',
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
        }),
      }),
    );
  });

  it('devuelve undefined cuando la respuesta tiene status 204', async () => {
    fetchMock.mockResolvedValue(buildResponse({ ok: true, status: 204 }));

    const result = await api.removeCartItem('p1');

    expect(result).toBeUndefined();
  });

  it('devuelve undefined cuando la respuesta es 200 con cuerpo vacío (DELETE void)', async () => {
    fetchMock.mockResolvedValue(
      buildResponse({ ok: true, status: 200, textBody: '' }),
    );

    const result = await api.removeCartItem('p1');

    expect(result).toBeUndefined();
  });

  it('lanza ApiError con message y details cuando la respuesta no es ok y el body es JSON válido', async () => {
    fetchMock.mockResolvedValue(
      buildResponse({
        ok: false,
        status: 422,
        statusText: 'Unprocessable Entity',
        jsonBody: {
          message: 'Stock insuficiente',
          details: { productId: 'p1' },
        },
      }),
    );

    await expect(api.listProducts()).rejects.toMatchObject({
      statusCode: 422,
      message: 'Stock insuficiente',
      details: { productId: 'p1' },
    });
    await expect(api.listProducts()).rejects.toBeInstanceOf(ApiError);
  });

  it('cae al statusText cuando la respuesta no ok no trae un body JSON parseable', async () => {
    fetchMock.mockResolvedValue(
      buildResponse({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        jsonRejects: true,
      }),
    );

    await expect(api.listProducts()).rejects.toMatchObject({
      statusCode: 500,
      message: 'Internal Server Error',
    });
  });

  it('cada método expone el endpoint y verbo HTTP correctos', async () => {
    fetchMock.mockResolvedValue(
      buildResponse({ ok: true, status: 200, jsonBody: {} }),
    );

    await api.getSession();
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/v1/session',
      expect.objectContaining({}),
    );

    await api.getProduct('p1');
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/v1/products/p1',
      expect.objectContaining({}),
    );

    await api.getCart();
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/v1/cart',
      expect.objectContaining({}),
    );

    await api.addCartItem('p1', 2);
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/v1/cart/items',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ productId: 'p1', quantity: 2 }),
      }),
    );

    await api.setCartItemQuantity('p1', 3);
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/v1/cart/items/p1',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ quantity: 3 }),
      }),
    );

    await api.listPaymentMethods();
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/v1/payment-methods',
      expect.objectContaining({}),
    );

    await api.checkout('webpay', 'card-1');
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/v1/checkout',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ provider: 'webpay', cardId: 'card-1' }),
      }),
    );

    await api.listOrders();
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/v1/orders?page=1&pageSize=12',
      expect.objectContaining({}),
    );

    await api.getOrder('order-1');
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/v1/orders/order-1',
      expect.objectContaining({}),
    );

    await api.cancelOrder('order-1');
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/v1/orders/order-1/cancel',
      expect.objectContaining({ method: 'POST' }),
    );

    await api.retryOrder('order-1', 'webpay', 'card-1');
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/v1/orders/order-1/retry',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ provider: 'webpay', cardId: 'card-1' }),
      }),
    );

    await api.getOrderTimeline('order-1');
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/v1/orders/order-1/timeline',
      expect.objectContaining({}),
    );

    await api.refundOrder('order-1');
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/v1/orders/order-1/refund',
      expect.objectContaining({ method: 'POST' }),
    );

    await api.listCards();
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/v1/cards',
      expect.objectContaining({}),
    );

    await api.enrollCard();
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/v1/cards/enroll',
      expect.objectContaining({ method: 'POST' }),
    );

    await api.deleteCard('card-1');
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/v1/cards/card-1',
      expect.objectContaining({ method: 'DELETE' }),
    );
  });

  it('lanza ApiError con el mensaje por defecto cuando el body no trae message', async () => {
    fetchMock.mockResolvedValue(
      buildResponse({ ok: false, status: 400, jsonBody: {} }),
    );

    await expect(api.listProducts()).rejects.toMatchObject({
      statusCode: 400,
      message: 'Error inesperado',
    });
  });

  it('usa NEXT_PUBLIC_API_URL como origen cuando está definida', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.example.com');
    vi.resetModules();
    fetchMock.mockResolvedValue(
      buildResponse({ ok: true, status: 200, jsonBody: [] }),
    );

    const { api: apiWithBase } = await import('./api-client');
    await apiWithBase.listProducts();

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.com/api/v1/products?page=1&pageSize=12',
      expect.anything(),
    );

    vi.resetModules();
  });
});
