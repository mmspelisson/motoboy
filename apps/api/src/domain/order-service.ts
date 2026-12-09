import { randomUUID } from 'node:crypto';
import {
  calculatePrice,
  canTransition,
  formatBRL,
  isWithinWindow,
  type Order,
  type OrderDraft,
  type OrderEventType,
  type OrderStatus,
  type Payment,
  type PaymentInput,
  type Quote,
} from '@ee/shared';
import type { FastifyBaseLogger } from 'fastify';
import type { Config } from '../config';
import type { FoodyStatusUpdate, Integrations } from '../integrations';
import { DomainError, notFound } from '../lib/errors';
import type { EventBus } from '../lib/event-bus';
import { randomToken, signToken } from '../lib/token';
import type { OrderRepository } from '../repositories/order-repository';
import type { QuoteStore } from '../repositories/quote-store';
import type { TariffRepository } from '../repositories/tariff-repository';

interface Deps {
  config: Config;
  orders: OrderRepository;
  tariffs: TariffRepository;
  quotes: QuoteStore;
  integrations: Integrations;
  bus: EventBus;
  log: FastifyBaseLogger;
}

/**
 * Regras do ciclo de vida do pedido:
 * WhatsApp → orçamento → pedido → (Pix confirmado | dinheiro) → Foody → acompanhamento.
 * Toda mudança de status passa por `transition`, que valida, registra o evento,
 * salva, avisa os painéis em tempo real e manda WhatsApp para o cliente.
 */
export class OrderService {
  constructor(private readonly d: Deps) {}

  // ---------- WhatsApp ----------

  /** Link pessoal do formulário: carrega o telefone do cliente assinado, sem ele digitar. */
  customerLink(phone: string): string {
    const t = signToken({ phone }, this.d.config.tokenSecret, this.d.config.sessionTtlSeconds);
    return `${this.d.config.customerAppUrl}/?t=${encodeURIComponent(t)}`;
  }

  trackingLink(order: Pick<Order, 'publicToken'>): string {
    return `${this.d.config.customerAppUrl}/acompanhar/${order.publicToken}`;
  }

  /** Qualquer mensagem recebida responde com o link do formulário. */
  async handleInboundMessage(phone: string) {
    await this.d.integrations.whatsapp.sendText(
      phone,
      'Olá! 👋 Aqui é a Entrega Express. Para pedir seu motoboy mais rápido, preencha o pedido pelo link abaixo. ' +
        `Leva menos de um minuto e você paga por Pix ou em dinheiro.\n\n${this.customerLink(phone)}`,
    );
  }

  async lastPickupFor(phone: string) {
    return (await this.d.orders.findLastByPhone(phone))?.draft.pickup;
  }

  // ---------- Orçamento e criação ----------

  async quote(customerPhone: string, draft: OrderDraft): Promise<Quote> {
    const tariff = await this.d.tariffs.get();
    const route = await this.d.integrations.geo.route(draft.pickup, draft.dropoff);
    const when = draft.schedule.mode === 'scheduled' ? new Date(draft.schedule.deliverBy) : new Date();
    const ctx = {
      distanceKm: route.distanceKm,
      returnToPickup: draft.returnToPickup,
      night: isWithinWindow(when, tariff.surcharges.night.start, tariff.surcharges.night.end),
    };
    const pix = calculatePrice(tariff, { ...ctx, cash: false });
    const cash = calculatePrice(tariff, { ...ctx, cash: true });
    if (!pix.ok || !cash.ok) {
      throw new DomainError(
        'out_of_area',
        `Esse trajeto passa de ${tariff.maxDistanceKm} km, nossa área de atendimento. Chame a gente no WhatsApp que combinamos.`,
      );
    }

    const quote: Quote = {
      id: randomToken(16),
      distanceKm: route.distanceKm,
      etaMinutes: [route.durationMin + 10, route.durationMin + 20],
      prices: { pix: pix.price, cash: cash.price },
      expiresAt: new Date(Date.now() + this.d.config.quoteTtlSeconds * 1000).toISOString(),
    };
    this.d.quotes.save({ quote, draft, customerPhone, dropoffNeighborhood: route.dropoffNeighborhood });
    return quote;
  }

  async place(customerPhone: string, quoteId: string, paymentInput: PaymentInput): Promise<Order> {
    const stored = this.d.quotes.take(quoteId);
    if (!stored || stored.customerPhone !== customerPhone) {
      throw new DomainError('quote_expired', 'O valor calculado expirou. Toque em "Calcular valor" de novo.', 409);
    }

    const now = new Date().toISOString();
    const price = stored.quote.prices[paymentInput.method];
    const order: Order = {
      id: randomUUID(),
      number: await this.d.orders.nextNumber(),
      publicToken: randomToken(18),
      createdAt: now,
      customerPhone,
      draft: stored.draft,
      distanceKm: stored.quote.distanceKm,
      dropoffNeighborhood: stored.dropoffNeighborhood,
      price,
      payment: await this.buildPayment(paymentInput, price.totalCents, now),
      status: paymentInput.method === 'pix' ? 'awaiting_payment' : 'dispatching',
      events: [{ at: now, type: 'created' }],
    };
    if (order.payment.method === 'pix') order.events.push({ at: now, type: 'awaiting_payment' });

    await this.d.orders.insert(order);
    this.d.bus.publishOrder(order);
    this.d.log.info({ order: order.number, method: paymentInput.method }, 'pedido criado');

    if (order.payment.method === 'cash') return this.dispatch(order);

    await this.notify(order, `Seu pedido #${order.number} foi criado. Pague ${formatBRL(price.totalCents)} no Pix para o motoboy sair: ${this.trackingLink(order)}`);
    return order;
  }

  private async buildPayment(input: PaymentInput, totalCents: number, now: string): Promise<Payment> {
    if (input.method === 'cash') {
      if (input.changeForCents !== undefined && input.changeForCents < totalCents) {
        throw new DomainError('invalid_change', 'O troco precisa ser para um valor maior que o da entrega.');
      }
      return { method: 'cash', payer: input.payer, changeForCents: input.changeForCents };
    }
    const charge = await this.d.integrations.pix.createCharge({
      reference: now,
      amountCents: totalCents,
      expiresInSeconds: this.d.config.pixExpiresSeconds,
      description: 'Entrega Express - corrida de motoboy',
    });
    return { method: 'pix', status: 'pending', ...charge };
  }

  // ---------- Pagamento ----------

  /** Chamado pelo webhook do gateway Pix. Idempotente: confirmar duas vezes não duplica nada. */
  async confirmPixPayment(txid: string): Promise<Order> {
    const order = await this.d.orders.findByPixTxid(txid);
    if (!order || order.payment.method !== 'pix') throw notFound('Cobrança Pix');
    if (order.payment.status === 'paid') return order;
    if (order.status !== 'awaiting_payment') {
      // Pagou depois de vencer ou de cancelar: devolve o dinheiro e registra.
      await this.d.integrations.pix.refund(txid, order.price.totalCents);
      order.payment.status = 'refunded';
      return this.record(order, 'refunded', 'Pagamento recebido após o vencimento ou cancelamento');
    }
    const now = new Date().toISOString();
    order.payment = { ...order.payment, status: 'paid', paidAt: now };
    order.events.push({ at: now, type: 'paid' });
    return this.dispatch(order);
  }

  /** Varredura periódica: marca Pix vencidos. */
  async expireOverduePix(): Promise<void> {
    const now = new Date();
    for (const order of await this.d.orders.list()) {
      if (order.status === 'awaiting_payment' && order.payment.method === 'pix' && new Date(order.payment.expiresAt) < now) {
        order.payment.status = 'expired';
        await this.transition(order, 'pix_expired');
      }
    }
  }

  // ---------- Foody ----------

  private async dispatch(order: Order, event: OrderEventType = 'dispatching'): Promise<Order> {
    try {
      const { foodyId } = await this.d.integrations.foody.createDelivery(order);
      order.foodyId = foodyId;
      order.lastError = undefined;
      return await this.transition(order, 'dispatching', undefined, event);
    } catch (err) {
      order.lastError = err instanceof Error ? err.message : String(err);
      this.d.log.error({ order: order.number, err: order.lastError }, 'falha ao criar entrega no Foody');
      return this.transition(order, 'foody_error', order.lastError);
    }
  }

  /** Chamado pelo webhook do Foody. */
  async applyFoodyUpdate(update: FoodyStatusUpdate): Promise<Order | null> {
    const order = await this.d.orders.findByFoodyId(update.foodyId);
    if (!order) return null;
    if (update.courier) order.courier = update.courier;
    if (!canTransition(order.status, update.status)) {
      this.d.log.warn({ order: order.number, from: order.status, to: update.status }, 'status do Foody ignorado');
      return order;
    }
    return this.transition(order, update.status);
  }

  // ---------- Ações do administrador ----------

  async retryDispatch(orderId: string, dropoffFix?: { street?: string; number?: string; complement?: string }) {
    const order = await this.d.orders.findById(orderId);
    if (!order) throw notFound();
    if (order.status !== 'foody_error') throw new DomainError('invalid_state', 'Só dá para reenviar pedidos com erro no envio.');
    if (dropoffFix) order.draft.dropoff = { ...order.draft.dropoff, ...dropoffFix };
    return this.dispatch(order, 'resent');
  }

  async cancel(orderId: string, reason = 'Cancelado pelo administrador') {
    const order = await this.d.orders.findById(orderId);
    if (!order) throw notFound();
    if (!canTransition(order.status, 'canceled')) throw new DomainError('invalid_state', 'Esse pedido não pode mais ser cancelado.');
    if (order.foodyId) await this.d.integrations.foody.cancelDelivery(order.foodyId);
    if (order.payment.method === 'pix' && order.payment.status === 'paid') {
      await this.d.integrations.pix.refund(order.payment.txid, order.price.totalCents);
      order.payment.status = 'refunded';
      order.events.push({ at: new Date().toISOString(), type: 'refunded' });
    }
    return this.transition(order, 'canceled', reason);
  }

  // ---------- Infra interna ----------

  private async transition(order: Order, to: OrderStatus, note?: string, eventType: OrderEventType = to): Promise<Order> {
    if (order.status !== to && !canTransition(order.status, to)) {
      throw new DomainError('invalid_state', `Transição inválida: ${order.status} → ${to}`);
    }
    order.status = to;
    return this.record(order, eventType, note);
  }

  private async record(order: Order, type: OrderEventType, note?: string): Promise<Order> {
    order.events.push({ at: new Date().toISOString(), type, ...(note ? { note } : {}) });
    await this.d.orders.update(order);
    this.d.bus.publishOrder(order);
    await this.notifyStatus(order, type);
    return order;
  }

  private async notifyStatus(order: Order, type: OrderEventType) {
    const link = this.trackingLink(order);
    const msg: Partial<Record<OrderEventType, string>> = {
      dispatching: `Pedido #${order.number} confirmado! Já estamos chamando um motoboy. Acompanhe: ${link}`,
      to_pickup: `${order.courier?.name ?? 'O motoboy'} está indo buscar sua encomenda. ${link}`,
      delivering: `Encomenda retirada! Está a caminho de ${order.draft.dropoff.recipientName}. ${link}`,
      delivered: `Pedido #${order.number} entregue. Obrigado por usar a Entrega Express!`,
      pix_expired: `O Pix do pedido #${order.number} venceu sem pagamento. Se ainda precisar, é só mandar uma mensagem.`,
      canceled: `O pedido #${order.number} foi cancelado.${order.payment.method === 'pix' && order.payment.status === 'refunded' ? ' O Pix será estornado.' : ''}`,
    };
    const text = msg[type];
    if (text) await this.notify(order, text);
  }

  private async notify(order: Order, text: string) {
    try {
      await this.d.integrations.whatsapp.sendText(order.customerPhone, text);
    } catch (err) {
      // Falha no WhatsApp nunca derruba o pedido.
      this.d.log.warn({ order: order.number, err }, 'falha ao enviar WhatsApp');
    }
  }
}
