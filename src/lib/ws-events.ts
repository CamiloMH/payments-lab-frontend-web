/** Nombres de eventos emitidos por el gateway WebSocket de la API (espejo de `payments-lab-api-service`). */
export enum WsEvent {
  StockChanged = 'stock.changed',
  /** Una orden quedó resuelta: reemplaza el polling de `getOrder`. */
  OrderSettled = 'order.settled',
  /** Una tarjeta Oneclick quedó inscrita: reemplaza el polling de `listCards`. */
  CardEnrolled = 'card.enrolled',
}

/** Mensajes que el cliente envía para unirse a una room dinámica. */
export enum WsJoinMessage {
  JoinStore = 'join:store',
  JoinOrder = 'join:order',
  JoinSession = 'join:session',
}

export interface StockChangedPayload {
  productId: string;
  available: number;
  occurredAt: string;
}

export interface OrderSettledPayload {
  orderId: string;
  status: string;
  occurredAt: string;
}

export interface CardEnrolledPayload {
  cardId: string;
  cardType: string;
  cardLast4: string;
  occurredAt: string;
}
