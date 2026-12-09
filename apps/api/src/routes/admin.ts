import { tariffSchema } from '@ee/shared';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { AppContext } from '../app';
import { DomainError } from '../lib/errors';
import { openSse } from '../lib/sse';
import { safeEqual } from '../lib/token';

/**
 * Rotas do painel. Autenticação provisória por chave única (ADMIN_ACCESS_KEY).
 * Próximo passo: usuários com login próprio (ver docs/arquitetura.md).
 */
export async function adminRoutes(app: FastifyInstance, { service, orders, tariffs, bus, config }: AppContext) {
  app.addHook('onRequest', async (req) => {
    const header = req.headers.authorization?.replace(/^Bearer\s+/i, '');
    // EventSource não envia cabeçalhos, por isso o stream aceita a chave na query.
    const query = (req.query as { key?: string } | undefined)?.key;
    const key = header ?? query ?? '';
    if (!safeEqual(key, config.adminAccessKey)) throw new DomainError('unauthorized', 'Chave de acesso inválida.', 401);
  });

  app.get('/auth', async () => ({ ok: true }));

  app.get('/orders', async (req) => {
    const { days } = z.object({ days: z.coerce.number().int().min(1).max(90).default(1) }).parse(req.query);
    const since = new Date();
    since.setHours(0, 0, 0, 0);
    since.setDate(since.getDate() - (days - 1));
    return orders.list({ since });
  });

  app.get('/stream', async (req, reply) => {
    let off = () => {};
    const send = openSse(req, reply, () => off());
    off = bus.onOrder((o) => send('order', o));
  });

  app.post<{ Params: { id: string } }>('/orders/:id/cancel', async (req) => service.cancel(req.params.id));

  app.post<{ Params: { id: string } }>('/orders/:id/retry', async (req) => {
    const body = z
      .object({
        dropoff: z
          .object({ street: z.string().trim().min(3), number: z.string().trim().min(1), complement: z.string().trim().optional() })
          .partial()
          .optional(),
      })
      .parse(req.body ?? {});
    return service.retryDispatch(req.params.id, body.dropoff);
  });

  app.get('/tariff', async () => tariffs.get());
  app.put('/tariff', async (req) => tariffs.save(tariffSchema.parse(req.body)));
}
