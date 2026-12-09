import type { OrderEventType, OrderStatus } from './types';

export type StatusTone = 'ok' | 'warn' | 'bad' | 'info' | 'off';
export type StatusGroup = 'payment' | 'active' | 'attention' | 'done';

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: StatusTone; group: StatusGroup }> = {
  awaiting_payment: { label: 'Aguardando Pix', tone: 'warn', group: 'payment' },
  dispatching: { label: 'Procurando motoboy', tone: 'info', group: 'active' },
  to_pickup: { label: 'Indo coletar', tone: 'info', group: 'active' },
  delivering: { label: 'Em entrega', tone: 'info', group: 'active' },
  delivered: { label: 'Entregue', tone: 'ok', group: 'done' },
  canceled: { label: 'Cancelado', tone: 'off', group: 'done' },
  pix_expired: { label: 'Pix vencido', tone: 'bad', group: 'attention' },
  foody_error: { label: 'Erro no envio ao Foody', tone: 'bad', group: 'attention' },
};

export const EVENT_LABEL: Record<OrderEventType, string> = {
  created: 'Pedido criado',
  awaiting_payment: 'Pix gerado',
  paid: 'Pagamento confirmado',
  pix_expired: 'Pix expirou sem pagamento',
  dispatching: 'Enviado ao Foody',
  resent: 'Reenviado ao Foody',
  to_pickup: 'Motoboy aceitou e foi coletar',
  delivering: 'Coletado, saiu para entrega',
  delivered: 'Entregue',
  canceled: 'Cancelado',
  refunded: 'Pix estornado',
  foody_error: 'Erro ao enviar ao Foody',
};

/** Linha do tempo que o cliente vê no acompanhamento. */
export const CUSTOMER_STEPS = [
  { status: 'dispatching', label: 'Pedido enviado ao despacho' },
  { status: 'to_pickup', label: 'Motoboy a caminho da coleta' },
  { status: 'delivering', label: 'Encomenda retirada, a caminho do destino' },
  { status: 'delivered', label: 'Entregue' },
] as const satisfies readonly { status: OrderStatus; label: string }[];

/** Índice da etapa atual na linha do tempo do cliente (-1 = ainda não começou). */
export function customerStepIndex(status: OrderStatus): number {
  return CUSTOMER_STEPS.findIndex((s) => s.status === status);
}

/** Transições permitidas. Qualquer outra é ignorada (ex.: webhook atrasado do Foody). */
export const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  awaiting_payment: ['dispatching', 'foody_error', 'pix_expired', 'canceled'],
  pix_expired: ['canceled'],
  foody_error: ['dispatching', 'canceled'],
  dispatching: ['to_pickup', 'delivering', 'delivered', 'canceled', 'foody_error'],
  to_pickup: ['delivering', 'delivered', 'canceled'],
  delivering: ['delivered', 'canceled'],
  delivered: [],
  canceled: [],
};

export const canTransition = (from: OrderStatus, to: OrderStatus) => ALLOWED_TRANSITIONS[from].includes(to);
