import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { AppContext } from '../app';
import { notFound } from '../lib/errors';

/** Atalhos de desenvolvimento. Só são registrados com INTEGRATIONS=mock. */
export async function devRoutes(app: FastifyInstance, { service, orders }: AppContext) {
  // Gera o link que o cliente receberia no WhatsApp.
  app.get('/api/dev/link', async (req) => {
    const { phone } = z.object({ phone: z.string().default('45999123456') }).parse(req.query);
    return { url: service.customerLink(phone.replace(/\D/g, '')) };
  });

  // Simula uma mensagem chegando no WhatsApp.
  app.post('/api/dev/whatsapp', async (req) => {
    const { phone } = z.object({ phone: z.string() }).parse(req.body);
    await service.handleInboundMessage(phone.replace(/\D/g, ''));
    return { ok: true };
  });

  // Simula o banco confirmando o Pix.
  app.post<{ Params: { token: string } }>('/api/dev/orders/:token/pay', async (req) => {
    const order = await orders.findByPublicToken(req.params.token);
    if (!order || order.payment.method !== 'pix') throw notFound();
    await service.confirmPixPayment(order.payment.txid);
    return { ok: true };
  });
}
