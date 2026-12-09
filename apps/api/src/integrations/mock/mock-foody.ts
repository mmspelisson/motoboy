import type { Courier, Order } from '@ee/shared';
import { randomToken } from '../../lib/token';
import type { FoodyClient, MockHooks } from '../types';

const COURIERS: Courier[] = [
  { name: 'Carlos R.', vehicle: 'Honda CG 160, vermelha', plate: 'BRA2E19' },
  { name: 'Diego S.', vehicle: 'Yamaha Factor 150, preta', plate: 'QTP4F21' },
  { name: 'Rafael T.', vehicle: 'Honda Biz 125, azul', plate: 'AYK7C03' },
];

/**
 * Imita o despacho do Foody: aceita a entrega e, alguns segundos depois,
 * "dispara os webhooks" de motoboy designado, coleta e entrega.
 * Para testar o erro de envio, use "erro" no endereço de entrega.
 */
export class MockFoodyClient implements FoodyClient {
  private readonly timers = new Map<string, NodeJS.Timeout[]>();

  constructor(
    private readonly hooks: () => MockHooks,
    private readonly speed = 1,
  ) {}

  async createDelivery(order: Order) {
    if (/erro/i.test(order.draft.dropoff.street)) {
      throw new Error('Foody recusou: endereço de entrega não localizado');
    }
    const foodyId = `FD-${randomToken(4).toUpperCase().replace(/[^A-Z0-9]/g, '')}${order.number}`;
    const courier = COURIERS[order.number % COURIERS.length];
    const at = (s: number, fn: () => void) => setTimeout(fn, (s * 1000) / this.speed);
    this.timers.set(foodyId, [
      at(5, () => this.hooks().onFoodyStatus({ foodyId, status: 'to_pickup', courier })),
      at(14, () => this.hooks().onFoodyStatus({ foodyId, status: 'delivering' })),
      at(30, () => this.hooks().onFoodyStatus({ foodyId, status: 'delivered' })),
    ]);
    return { foodyId };
  }

  async cancelDelivery(foodyId: string) {
    this.timers.get(foodyId)?.forEach(clearTimeout);
    this.timers.delete(foodyId);
  }
}
