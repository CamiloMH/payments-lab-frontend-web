/** Producto del catálogo con su disponibilidad calculada por la API (forma pública, ver `ProductResponse` en el backend). */
export interface ProductDto {
  id: string;
  name: string;
  description: string;
  priceClp: number;
  imageUrl: string | null;
  available: number;
}

export interface CartItemDto {
  id: string;
  productId: string;
  quantity: number;
}

export interface CartDto {
  id: string;
  items: CartItemDto[];
}

export interface PaymentMethodDto {
  id: string;
  labelKey: string;
  requiresInscribedCard: boolean;
}

/** Snapshot de un ítem de orden (nombre/precio congelados al momento del checkout, ver `OrderItemResponse`). */
export interface OrderItemDto {
  id: string;
  productId: string;
  productName: string;
  unitPriceClp: number;
  quantity: number;
  /** Imagen actual del producto (de la relación, no snapshot), o `null` si no tiene. */
  imageUrl?: string | null;
}

export interface OrderDto {
  id: string;
  /** Número de orden legible para el usuario, aleatorio y no correlativo. `null` en órdenes antiguas. */
  orderNumber?: string | null;
  status: string;
  totalClp: number;
  expiresAt: string;
  createdAt: string;
  items: OrderItemDto[];
  /** Proveedor de pago de la última interacción de la orden, o `null` si aún no hay ninguna. */
  paymentMethod?: string | null;
  /** Últimos 4 dígitos de la tarjeta usada, si el PSP los informó. */
  cardLast4?: string | null;
}

/** Una entrada de la bitácora de trazabilidad de pagos (`GET /orders/:id/traces`), sin la respuesta cruda del PSP. */
export interface PaymentTraceDto {
  id: string;
  provider: string;
  type: string;
  source: string;
  approved: boolean | null;
  attemptStatus: string | null;
  responseCode: string | null;
  cardLast4: string | null;
  createdAt: string;
}

/** Evento del audit log de una orden (ver `OrderEventResponse`); todos los campos son seguros por construcción. */
export interface OrderEventDto {
  id: string;
  type: string;
  fromStatus: string | null;
  toStatus: string | null;
  provider: string | null;
  attemptId: string | null;
  detail: string | null;
  createdAt: string;
}

export type PaymentInitiationDto =
  | { kind: 'form_post'; url: string; fields: Record<string, string> }
  | { kind: 'url'; url: string }
  | { kind: 'none' };

export interface CheckoutResponseDto {
  order: OrderDto;
  initiation: PaymentInitiationDto;
}

export interface InscribedCardDto {
  id: string;
  cardType: string;
  cardLast4: string;
}

/** Página de resultados server-side; contrato común de los endpoints paginados de la API. */
export interface PageDto<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/** Error HTTP normalizado, tal como lo emite `HttpExceptionFilter` de la API. */
export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Origen absoluto de la API (front estático, sin rewrites propios). */
const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? '';

/** Fetch wrapper hacia la API; envía la cookie de sesión en requests cross-origin. */
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}/api/v1${path}`, {
    ...init,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });

  if (!response.ok) {
    const body = await response
      .json()
      .catch(() => ({ message: response.statusText }));
    throw new ApiError(
      response.status,
      body.message ?? 'Error inesperado',
      body.details,
    );
  }

  // Muchos endpoints `void` (DELETE de carrito/tarjeta) responden sin cuerpo. Un
  // 200 vacío no es 204, así que leemos como texto y solo parseamos si hay
  // contenido; de lo contrario `response.json()` lanza «Unexpected end of JSON input».
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** Cliente HTTP de la API, un método por endpoint. Todas las llamadas envían cookies (sesión). */
export const api = {
  getSession: () => request<{ id: string }>('/session'),
  listProducts: (page = 1, pageSize = 12) =>
    request<PageDto<ProductDto>>(`/products?page=${page}&pageSize=${pageSize}`),
  getProduct: (id: string) => request<ProductDto>(`/products/${id}`),

  getCart: () => request<CartDto>('/cart'),
  addCartItem: (productId: string, quantity: number) =>
    request<CartItemDto>('/cart/items', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity }),
    }),
  setCartItemQuantity: (productId: string, quantity: number) =>
    request<CartItemDto | null>(`/cart/items/${productId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    }),
  removeCartItem: (productId: string) =>
    request<void>(`/cart/items/${productId}`, { method: 'DELETE' }),

  listPaymentMethods: () => request<PaymentMethodDto[]>('/payment-methods'),
  checkout: (provider: string, cardId?: string) =>
    request<CheckoutResponseDto>('/checkout', {
      method: 'POST',
      body: JSON.stringify({ provider, cardId }),
    }),

  listOrders: (page = 1, pageSize = 12) =>
    request<PageDto<OrderDto>>(`/orders?page=${page}&pageSize=${pageSize}`),
  getOrder: (id: string) => request<OrderDto>(`/orders/${id}`),
  cancelOrder: (id: string) =>
    request<OrderDto>(`/orders/${id}/cancel`, { method: 'POST' }),
  retryOrder: (id: string, provider: string, cardId?: string) =>
    request<CheckoutResponseDto>(`/orders/${id}/retry`, {
      method: 'POST',
      body: JSON.stringify({ provider, cardId }),
    }),
  getOrderTimeline: (id: string) =>
    request<OrderEventDto[]>(`/orders/${id}/timeline`),
  getOrderTraces: (id: string) =>
    request<PaymentTraceDto[]>(`/orders/${id}/traces`),
  refundOrder: (id: string) =>
    request<OrderDto>(`/orders/${id}/refund`, { method: 'POST' }),

  listCards: () => request<InscribedCardDto[]>('/cards'),
  enrollCard: () =>
    request<PaymentInitiationDto>('/cards/enroll', { method: 'POST' }),
  deleteCard: (id: string) =>
    request<void>(`/cards/${id}`, { method: 'DELETE' }),
};
