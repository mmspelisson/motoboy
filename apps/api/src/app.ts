import cors from '@fastify/cors';
import Fastify, { type FastifyError } from 'fastify';
import { ZodError } from 'zod';
import type { ApiErrorBody } from '@ee/shared';
import { config, type Config } from './config';
import { OrderService } from './domain/order-service';
import { createIntegrations } from './integrations';
import type { MockHooks } from './integrations/types';
import { DomainError } from './lib/errors';
import { EventBus } from './lib/event-bus';
import { InMemoryOrderRepository, type OrderRepository } from './repositories/order-repository';
import { QuoteStore } from './repositories/quote-store';
import { InMemoryTariffRepository, type TariffRepository } from './repositories/tariff-repository';
import { adminRoutes } from './routes/admin';
import { devRoutes } from './routes/dev';
import { publicRoutes } from './routes/public';
import { webhookRoutes } from './routes/webhooks';

export interface AppContext {
  config: Config;
  service: OrderService;
  orders: OrderRepository;
  tariffs: TariffRepository;
  bus: EventBus;
}

/** Composition root: o único lugar que decide quais implementações concretas são usadas. */
export async function buildApp() {
  const app = Fastify({
    logger: config.isDev
      ? { transport: { target: 'pino-pretty', options: { translateTime: 'HH:MM:ss', ignore: 'pid,hostname' } } }
      : true,
    trustProxy: true,
  });

  const orders = new InMemoryOrderRepository();
  const tariffs = new InMemoryTariffRepository();
  const bus = new EventBus();
  let hooks: MockHooks | undefined;
  const integrations = createIntegrations(config, () => hooks!);
  const service = new OrderService({ config, orders, tariffs, quotes: new QuoteStore(), integrations, bus, log: app.log });
  hooks = {
    onFoodyStatus: (u) => void service.applyFoodyUpdate(u).catch((err) => app.log.error(err)),
  };

  await app.register(cors, { origin: [config.customerAppUrl, config.adminAppUrl], credentials: false });

  app.setErrorHandler((err: FastifyError | Error, req, reply) => {
    if (err instanceof ZodError) {
      const fields: Record<string, string> = {};
      for (const issue of err.issues) fields[issue.path.join('.')] ??= issue.message;
      const body: ApiErrorBody = { error: 'validation', message: 'Confira os campos destacados.', fields };
      return reply.code(400).send(body);
    }
    if (err instanceof DomainError) {
      return reply.code(err.httpStatus).send({ error: err.code, message: err.message } satisfies ApiErrorBody);
    }
    req.log.error(err);
    const status = 'statusCode' in err && err.statusCode ? err.statusCode : 500;
    return reply
      .code(status)
      .send({ error: 'internal', message: status < 500 ? err.message : 'Algo deu errado. Tente de novo em instantes.' });
  });

  const ctx: AppContext = { config, service, orders, tariffs, bus };
  app.get('/health', async () => ({ ok: true }));
  await app.register(async (s) => publicRoutes(s, ctx));
  await app.register(async (s) => adminRoutes(s, ctx), { prefix: '/api/admin' });
  await app.register(async (s) => webhookRoutes(s, ctx));
  if (config.integrations === 'mock') await app.register(async (s) => devRoutes(s, ctx));

  return { app, ctx };
}
