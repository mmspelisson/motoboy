import { orderDraftSchema, placeOrderSchema } from '@ee/shared';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { AppContext } from '../app';
import { toPublicOrder } from '../domain/views';
import { DomainError, notFound } from '../lib/errors';
import { openSse } from '../lib/sse';
import { verifyToken } from '../lib/token';

/** Rotas usadas pelo PWA do cliente. A sessão é o token assinado que veio no link do WhatsApp. */
export async function publicRoutes(app: FastifyInstance, { service, orders, bus, config }: AppContext) {
  const sessionPhone = (req: FastifyRequest): string => {
    const token = req.headers['x-session'];
    const data = typeof token === 'string' ? verifyToken<{ phone: string }>(token, config.tokenSecret) : null;
    if (!data?.phone) {
      throw new DomainError('invalid_session', 'Este link expirou. Mande uma mensagem no WhatsApp para receber um novo.', 401);
    }
    return data.phone;
  };

  app.get('/api/session', async (req) => {
    const phone = sessionPhone(req);
    return { phone, lastPickup: await service.lastPickupFor(phone) };
  });

  app.post('/api/quotes', async (req) => {
    const phone = sessionPhone(req);
    const { draft } = z.object({ draft: orderDraftSchema }).parse(req.body);
    return service.quote(phone, draft);
  });

  app.post('/api/orders', async (req, reply) => {
    const phone = sessionPhone(req);
    const input = placeOrderSchema.parse(req.body);
    const order = await service.place(phone, input.quoteId, input.payment);
    return reply.code(201).send(toPublicOrder(order));
  });

  app.get<{ Params: { token: string } }>('/api/orders/:token', async (req) => {
    const order = await orders.findByPublicToken(req.params.token);
    if (!order) throw notFound();
    return toPublicOrder(order);
  });

  app.get<{ Params: { token: string } }>('/api/orders/:token/stream', async (req, reply) => {
    const order = await orders.findByPublicToken(req.params.token);
    if (!order) throw notFound();
    let off = () => {};
    const send = openSse(req, reply, () => off());
    send('order', toPublicOrder(order));
    off = bus.onOrder((o) => {
      if (o.publicToken === order.publicToken) send('order', toPublicOrder(o));
    });
  });
}
