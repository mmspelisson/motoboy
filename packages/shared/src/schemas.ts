import { z } from 'zod';

// Mensagens padrão em português (as específicas de cada campo ficam nos schemas abaixo).
z.config(z.locales.pt());
z.config({
  customError: (iss) => {
    if (iss.code === 'invalid_type') return iss.input == null ? 'Campo obrigatório' : 'Valor inválido';
    if (iss.code === 'invalid_value') return 'Opção inválida';
    return undefined;
  },
});

/** Telefone brasileiro: guarda só os dígitos (DDD + número, 10 ou 11 dígitos). */
export const phoneSchema = z
  .string()
  .transform((s) => s.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, ''))
  .pipe(z.string().min(10, 'Telefone inválido').max(11, 'Telefone inválido'));

export const addressSchema = z.object({
  street: z.string().trim().min(3, 'Informe a rua ou o CEP').max(120),
  number: z.string().trim().min(1, 'Informe o número').max(10),
  complement: z.string().trim().max(80).optional(),
});

export const pickupSchema = addressSchema.extend({
  name: z.string().trim().min(2, 'Informe o nome do local ou de quem envia').max(80),
  phone: phoneSchema,
});

export const dropoffSchema = addressSchema.extend({
  recipientName: z.string().trim().min(2, 'Informe quem vai receber').max(80),
  recipientPhone: phoneSchema,
  recipientEmail: z.string().trim().email('E-mail inválido').optional().or(z.literal('').transform(() => undefined)),
});

export const ITEM_KINDS = ['document', 'small_package', 'food', 'other'] as const;

export const scheduleSchema = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('now') }),
  z.object({
    mode: z.literal('scheduled'),
    deliverBy: z
      .string()
      .datetime({ offset: true, message: 'Informe a data e a hora' })
      .refine((v) => new Date(v).getTime() > Date.now(), 'Escolha um horário no futuro'),
  }),
]);

/** O que o cliente preenche no PWA. Mesmos campos do formulário do Foody Delivery. */
export const orderDraftSchema = z.object({
  pickup: pickupSchema,
  dropoff: dropoffSchema,
  returnToPickup: z.boolean(),
  schedule: scheduleSchema,
  itemKind: z.enum(ITEM_KINDS),
  details: z.string().trim().max(300).optional(),
  notes: z.string().trim().max(300).optional(),
});

export const paymentInputSchema = z.discriminatedUnion('method', [
  z.object({ method: z.literal('pix') }),
  z.object({
    method: z.literal('cash'),
    payer: z.enum(['pickup', 'dropoff']),
    /** Troco para quanto, em centavos. */
    changeForCents: z.number().int().positive().optional(),
  }),
]);

export const placeOrderSchema = z.object({
  quoteId: z.string().min(8),
  payment: paymentInputSchema,
});

const cents = z.number().int().min(0).max(1_000_000);
const percent = z.number().min(0).max(500);
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM');

export const tariffSchema = z.object({
  mode: z.enum(['per_km', 'bands']),
  perKm: z.object({ baseCents: cents, perKmCents: cents, minimumCents: cents }),
  bands: z.array(z.object({ upToKm: z.number().positive().max(500), priceCents: cents })).max(30),
  extraPerKmCents: cents,
  surcharges: z.object({
    returnToPickup: z.object({ enabled: z.boolean(), percent }),
    night: z.object({ enabled: z.boolean(), percent, start: hhmm, end: hhmm }),
    rain: z.object({ enabled: z.boolean(), amountCents: cents }),
    cash: z.object({ enabled: z.boolean(), amountCents: cents }),
  }),
  maxDistanceKm: z.number().positive().max(500),
});

export type OrderDraft = z.infer<typeof orderDraftSchema>;
export type OrderDraftInput = z.input<typeof orderDraftSchema>;
export type Address = z.infer<typeof addressSchema>;
export type Pickup = z.infer<typeof pickupSchema>;
export type Dropoff = z.infer<typeof dropoffSchema>;
export type ItemKind = (typeof ITEM_KINDS)[number];
export type PaymentInput = z.infer<typeof paymentInputSchema>;
export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;
export type TariffTable = z.infer<typeof tariffSchema>;

export const ITEM_KIND_LABEL: Record<ItemKind, string> = {
  document: 'Documento',
  small_package: 'Pacote pequeno',
  food: 'Comida',
  other: 'Outro',
};
