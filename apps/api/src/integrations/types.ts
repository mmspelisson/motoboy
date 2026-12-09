import type { Address, Cents, Courier, Order } from '@ee/shared';

/**
 * Contratos das integrações externas. O domínio (OrderService) só conhece estas interfaces;
 * trocar de provedor Pix, de API de mapas ou ligar o Foody real não muda nenhuma regra de negócio.
 */

export interface RouteInfo {
  distanceKm: number;
  durationMin: number;
  dropoffNeighborhood?: string;
}

/** Distância e tempo entre coleta e entrega (Google Maps, Mapbox, OSRM...). */
export interface GeoProvider {
  route(from: Address, to: Address): Promise<RouteInfo>;
}

export interface PixCharge {
  txid: string;
  copyPaste: string;
  expiresAt: string;
}

/** Gateway Pix com webhook de confirmação (Efí, Mercado Pago, Asaas, banco...). */
export interface PixGateway {
  createCharge(input: { reference: string; amountCents: Cents; expiresInSeconds: number; description: string }): Promise<PixCharge>;
  refund(txid: string, amountCents: Cents): Promise<void>;
}

export type FoodyStatus = 'to_pickup' | 'delivering' | 'delivered' | 'canceled';

export interface FoodyStatusUpdate {
  foodyId: string;
  status: FoodyStatus;
  courier?: Courier;
}

/** API do Foody Delivery: cria a entrega no despacho e devolve status por webhook. */
export interface FoodyClient {
  createDelivery(order: Order): Promise<{ foodyId: string }>;
  cancelDelivery(foodyId: string): Promise<void>;
}

/** WhatsApp Business (Cloud API). */
export interface WhatsAppClient {
  sendText(toPhone: string, text: string): Promise<void>;
}

export interface Integrations {
  geo: GeoProvider;
  pix: PixGateway;
  foody: FoodyClient;
  whatsapp: WhatsAppClient;
}

/** Ganchos que as integrações simuladas usam para imitar os webhooks reais. */
export interface MockHooks {
  onFoodyStatus(update: FoodyStatusUpdate): void;
}
