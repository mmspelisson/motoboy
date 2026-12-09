import { buildApp } from './app';
import { config } from './config';
import { seedDemo } from './seed';

const { app, ctx } = await buildApp();

if (config.seedDemo) await seedDemo(ctx.orders);

// Marca Pix vencidos a cada 30 s.
const sweeper = setInterval(() => void ctx.service.expireOverduePix().catch((e) => app.log.error(e)), 30_000);

await app.listen({ port: config.port, host: config.host });

if (config.integrations === 'mock') {
  app.log.info(`Modo simulado. Link de teste do cliente:\n  ${ctx.service.customerLink('45999123456')}`);
  app.log.info(`Painel: ${config.adminAppUrl}  (chave: ${config.adminAccessKey})`);
}

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, async () => {
    clearInterval(sweeper);
    await app.close();
    process.exit(0);
  });
}
