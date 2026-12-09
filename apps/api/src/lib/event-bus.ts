import { EventEmitter } from 'node:events';
import type { Order } from '@ee/shared';

/**
 * Barramento interno de eventos. Hoje é em memória (uma instância da API).
 * Ao escalar para várias instâncias, troque por Redis pub/sub ou Postgres LISTEN/NOTIFY
 * mantendo esta mesma interface.
 */
export class EventBus {
  private readonly emitter = new EventEmitter().setMaxListeners(0);

  publishOrder(order: Order) {
    this.emitter.emit('order', order);
  }

  onOrder(listener: (order: Order) => void): () => void {
    this.emitter.on('order', listener);
    return () => this.emitter.off('order', listener);
  }
}
