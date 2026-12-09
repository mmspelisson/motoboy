import { z } from 'zod';

// Carrega o .env da raiz do monorepo (ou da pasta atual), se existir.
for (const file of ['.env', '../../.env']) {
  try {
    process.loadEnvFile(file);
    break;
  } catch {
    /* arquivo não existe: segue com as variáveis do ambiente */
  }
}

const DEV_SECRET = 'dev-secret-troque-em-producao-0000';
const DEV_ADMIN_KEY = 'admin-dev-123';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().default(3340),
  HOST: z.string().default('0.0.0.0'),
  CUSTOMER_APP_URL: z.string().url().default('http://localhost:5180'),
  ADMIN_APP_URL: z.string().url().default('http://localhost:5181'),
  TOKEN_SECRET: z.string().min(16).default(DEV_SECRET),
  ADMIN_ACCESS_KEY: z.string().min(8).default(DEV_ADMIN_KEY),
  INTEGRATIONS: z.enum(['mock', 'live']).default('mock'),
  SEED_DEMO: z.enum(['true', 'false']).default('true').transform((v) => v === 'true'),
  PIX_EXPIRES_SECONDS: z.coerce.number().int().min(60).default(600),
  WHATSAPP_VERIFY_TOKEN: z.string().optional(),
});

const env = schema.parse(process.env);

if (env.NODE_ENV === 'production') {
  if (env.TOKEN_SECRET === DEV_SECRET) throw new Error('Defina TOKEN_SECRET em produção.');
  if (env.ADMIN_ACCESS_KEY === DEV_ADMIN_KEY) throw new Error('Defina ADMIN_ACCESS_KEY em produção.');
  if (env.INTEGRATIONS === 'mock') throw new Error('Produção não pode rodar com INTEGRATIONS=mock.');
}

export const config = {
  env: env.NODE_ENV,
  isDev: env.NODE_ENV !== 'production',
  port: env.PORT,
  host: env.HOST,
  customerAppUrl: env.CUSTOMER_APP_URL.replace(/\/$/, ''),
  adminAppUrl: env.ADMIN_APP_URL.replace(/\/$/, ''),
  tokenSecret: env.TOKEN_SECRET,
  adminAccessKey: env.ADMIN_ACCESS_KEY,
  integrations: env.INTEGRATIONS,
  seedDemo: env.SEED_DEMO && env.INTEGRATIONS === 'mock',
  pixExpiresSeconds: env.PIX_EXPIRES_SECONDS,
  whatsappVerifyToken: env.WHATSAPP_VERIFY_TOKEN,
  /** Validade do link enviado pelo WhatsApp. */
  sessionTtlSeconds: 24 * 60 * 60,
  /** Validade de um orçamento antes de o cliente confirmar. */
  quoteTtlSeconds: 15 * 60,
} as const;

export type Config = typeof config;
