import type { Address, OrderDraft, TariffTable } from './schemas';

/** Todo valor em dinheiro é guardado em centavos (inteiro), nunca em float. */
export type Cents = number;

export type PaymentMethod = 'pix' | 'cash';
export type CashPayer = 'pickup' | 'dropoff';

export type OrderStatus =
  | 'awaiting_payment' // Pix gerado, esperando o banco confirmar
  | 'pix_expired' //      Pix venceu sem pagamento
  | 'dispatching' //      Criado no Foody, procurando motoboy
  | 'to_pickup' //        Motoboy aceitou e está indo coletar
  | 'delivering' //       Coletado, a caminho da entrega
  | 'delivered'
  | 'canceled'
  | 'foody_error'; //     Foody recusou ou falhou ao criar a entrega

export interface PriceLine {
  label: string;
  amountCents: Cents;
}
export interface PriceBreakdown {
  lines: PriceLine[];
  totalCents: Cents;
}

export interface Quote {
  id: string;
  distanceKm: number;
  etaMinutes: [number, number];
  /** Valor para cada forma de pagamento (dinheiro pode ter acréscimo). */
  prices: Record<PaymentMethod, PriceBreakdown>;
  expiresAt: string;
}

export type Payment =
  | {
      method: 'pix';
      status: 'pending' | 'paid' | 'expired' | 'refunded';
      txid: string;
      copyPaste: string;
      expiresAt: string;
      paidAt?: string;
    }
  | { method: 'cash'; payer: CashPayer; changeForCents?: Cents };

export interface Courier {
  name: string;
  vehicle?: string;
  plate?: string;
  phone?: string;
}

export type OrderEventType = OrderStatus | 'created' | 'paid' | 'refunded' | 'resent';

export interface OrderEvent {
  at: string;
  type: OrderEventType;
  note?: string;
}

/** Pedido completo, como a API e o painel enxergam. */
export interface Order {
  id: string;
  number: number;
  /** Token público e impossível de adivinhar, usado no link de acompanhamento. */
  publicToken: string;
  createdAt: string;
  customerPhone: string;
  draft: OrderDraft;
  distanceKm: number;
  dropoffNeighborhood?: string;
  price: PriceBreakdown;
  payment: Payment;
  status: OrderStatus;
  courier?: Courier;
  foodyId?: string;
  lastError?: string;
  events: OrderEvent[];
}

/** O que o cliente pode ver do próprio pedido (sem dados internos). */
export interface PublicOrder {
  token: string;
  number: number;
  status: OrderStatus;
  createdAt: string;
  pickup: Pick<Address, 'street' | 'number' | 'complement'> & { name: string };
  dropoff: Pick<Address, 'street' | 'number' | 'complement'> & { recipientName: string };
  returnToPickup: boolean;
  distanceKm: number;
  totalCents: Cents;
  payment:
    | { method: 'pix'; status: 'pending' | 'paid' | 'expired' | 'refunded'; copyPaste?: string; expiresAt?: string }
    | { method: 'cash'; payer: CashPayer; changeForCents?: Cents };
  courier?: Pick<Courier, 'name' | 'vehicle' | 'plate'>;
  events: OrderEvent[];
}

export interface CustomerSession {
  phone: string;
  /** Último endereço de coleta usado por esse telefone, para preencher o formulário. */
  lastPickup?: OrderDraft['pickup'];
}

export interface TariffRecord extends TariffTable {
  updatedAt: string;
}

export interface ApiErrorBody {
  error: string;
  message: string;
  fields?: Record<string, string>;
}
