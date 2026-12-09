import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { AppContext } from '../app';

/**
 * Entradas dos sistemas externos. IMPORTANTE antes de ir para produção:
 * validar a assinatura de cada webhook (X-Hub-Signature-256 da Meta, segredo do gateway Pix e do Foody).
 */
export async function webhookRoutes(app: FastifyInstance, { service, config }: AppContext) {
  // Verificação do webhook pela Meta (WhatsApp Cloud API).
  app.get('/webhooks/whatsapp', async (req, reply) => {
    const q = req.query as Record<string, string | undefined>;
    if (q['hub.mode'] === 'subscribe' && q['hub.verify_token'] && q['hub.verify_token'] === config.whatsappVerifyToken) {
      return reply.type('text/plain').send(q['hub.challenge'] ?? '');
    }
    return reply.code(403).send();
  });

  // Mensagem recebida → responde com o link do formulário.
  app.post('/webhooks/whatsapp', async (req, reply) => {
    const body = req.body as {
      entry?: { changes?: { value?: { messages?: { from?: string }[] } }[] }[];
    };
    const senders = new Set<string>();
    for (const entry of body.entry ?? [])
      for (const change of entry.changes ?? [])
        for (const msg of change.value?.messages ?? []) if (msg.from) senders.add(msg.from.replace(/^55/, ''));
    await Promise.all([...senders].map((phone) => service.handleInboundMessage(phone)));
    return reply.code(200).send();
  });

  // Confirmação do Pix pelo gateway. O formato real depende do provedor escolhido.
  app.post('/webhooks/pix', async (req, reply) => {
    const { txid } = z.object({ txid: z.string().min(4) }).parse(req.body);
    await service.confirmPixPayment(txid);
    return reply.code(200).send();
  });

  // Mudança de status do Foody. Mapear aqui o formato real quando a API do Foody for confirmada.
  app.post('/webhooks/foody', async (req, reply) => {
    const update = z
      .object({
        foodyId: z.string(),
        status: z.enum(['to_pickup', 'delivering', 'delivered', 'canceled']),
        courier: z.object({ name: z.string(), vehicle: z.string().optional(), plate: z.string().optional() }).optional(),
      })
      .parse(req.body);
    await service.applyFoodyUpdate(update);
    return reply.code(200).send();
  });
}
