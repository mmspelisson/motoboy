import type { Order } from '@ee/shared';

/**
 * Persistência dos pedidos. A implementação em memória serve para desenvolvimento;
 * em produção, implemente esta interface com Postgres (ver docs/arquitetura.md).
 */
export interface OrderRepository {
  nextNumber(): Promise<number>;
  insert(order: Order): Promise<void>;
  update(order: Order): Promise<void>;
  findById(id: string): Promise<Order | null>;
  findByPublicToken(token: string): Promise<Order | null>;
  findByPixTxid(txid: string): Promise<Order | null>;
  findByFoodyId(foodyId: string): Promise<Order | null>;
  findLastByPhone(phone: string): Promise<Order | null>;
  list(filter?: { since?: Date }): Promise<Order[]>;
}

export class InMemoryOrderRepository implements OrderRepository {
  private readonly orders = new Map<string, Order>();
  private seq = 4820;

  async nextNumber() {
    return ++this.seq;
  }
  async insert(order: Order) {
    this.orders.set(order.id, structuredClone(order));
  }
  async update(order: Order) {
    this.orders.set(order.id, structuredClone(order));
  }
  async findById(id: string) {
    return this.clone(this.orders.get(id));
  }
  async findByPublicToken(token: string) {
    return this.find((o) => o.publicToken === token);
  }
  async findByPixTxid(txid: string) {
    return this.find((o) => o.payment.method === 'pix' && o.payment.txid === txid);
  }
  async findByFoodyId(foodyId: string) {
    return this.find((o) => o.foodyId === foodyId);
  }
  async findLastByPhone(phone: string) {
    const list = await this.list();
    return list.find((o) => o.customerPhone === phone) ?? null;
  }
  async list(filter: { since?: Date } = {}) {
    return [...this.orders.values()]
      .filter((o) => !filter.since || new Date(o.createdAt) >= filter.since)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((o) => structuredClone(o));
  }

  private find(pred: (o: Order) => boolean) {
    for (const o of this.orders.values()) if (pred(o)) return structuredClone(o);
    return null;
  }
  private clone(o: Order | undefined) {
    return o ? structuredClone(o) : null;
  }
}
