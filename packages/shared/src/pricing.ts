import { formatKm } from './money';
import type { TariffTable } from './schemas';
import type { Cents, PriceBreakdown, PriceLine, TariffRecord } from './types';

export interface PriceContext {
  distanceKm: number;
  returnToPickup?: boolean;
  /** Pedido dentro da janela do adicional noturno (veja isWithinWindow). */
  night?: boolean;
  cash?: boolean;
}

export type PriceResult =
  | { ok: true; price: PriceBreakdown }
  | { ok: false; reason: 'out_of_area'; maxDistanceKm: number };

/** Arredonda para múltiplos de R$ 0,50, como a tabela da Entrega Express. */
const ROUND_TO: Cents = 50;

/**
 * Regra única de preço. A API usa para cobrar e o painel usa no simulador,
 * então o valor que o administrador simula é exatamente o valor cobrado.
 */
export function calculatePrice(t: TariffTable, ctx: PriceContext): PriceResult {
  const km = Math.max(0, ctx.distanceKm);
  if (km > t.maxDistanceKm) return { ok: false, reason: 'out_of_area', maxDistanceKm: t.maxDistanceKm };

  const lines: PriceLine[] = [];
  let base: Cents;

  if (t.mode === 'per_km') {
    const { baseCents, perKmCents, minimumCents } = t.perKm;
    base = Math.round(baseCents + km * perKmCents);
    lines.push({ label: `Saída + ${formatKm(km)}`, amountCents: base });
    if (base < minimumCents) {
      lines.push({ label: 'Ajuste para o valor mínimo', amountCents: minimumCents - base });
      base = minimumCents;
    }
  } else {
    const bands = [...t.bands].sort((a, b) => a.upToKm - b.upToKm);
    const band = bands.find((b) => km <= b.upToKm);
    if (band) {
      base = band.priceCents;
      lines.push({ label: `Faixa até ${formatKm(band.upToKm)}`, amountCents: base });
    } else {
      const last = bands.at(-1) ?? { upToKm: 0, priceCents: 0 };
      const extraKm = km - last.upToKm;
      const extra = Math.round(extraKm * t.extraPerKmCents);
      base = last.priceCents + extra;
      lines.push({ label: `Faixa até ${formatKm(last.upToKm)}`, amountCents: last.priceCents });
      lines.push({ label: `${formatKm(extraKm)} excedentes`, amountCents: extra });
    }
  }

  let total = base;
  const add = (label: string, amountCents: Cents) => {
    if (amountCents <= 0) return;
    lines.push({ label, amountCents });
    total += amountCents;
  };
  const s = t.surcharges;
  if (ctx.returnToPickup && s.returnToPickup.enabled)
    add(`Retorno ao ponto de coleta (${s.returnToPickup.percent}%)`, Math.round((base * s.returnToPickup.percent) / 100));
  if (ctx.night && s.night.enabled) add(`Adicional noturno (${s.night.percent}%)`, Math.round((base * s.night.percent) / 100));
  if (s.rain.enabled) add('Adicional de chuva', s.rain.amountCents);
  if (ctx.cash && s.cash.enabled) add('Pagamento em dinheiro', s.cash.amountCents);

  const rounded = Math.round(total / ROUND_TO) * ROUND_TO;
  if (rounded !== total) lines.push({ label: 'Arredondamento', amountCents: rounded - total });

  return { ok: true, price: { lines, totalCents: rounded } };
}

export const DEFAULT_TARIFF: TariffRecord = {
  mode: 'per_km',
  perKm: { baseCents: 600, perKmCents: 180, minimumCents: 1000 },
  bands: [
    { upToKm: 3, priceCents: 1000 },
    { upToKm: 5, priceCents: 1300 },
    { upToKm: 8, priceCents: 1700 },
    { upToKm: 12, priceCents: 2200 },
  ],
  extraPerKmCents: 200,
  surcharges: {
    returnToPickup: { enabled: true, percent: 50 },
    night: { enabled: true, percent: 20, start: '22:00', end: '06:00' },
    rain: { enabled: false, amountCents: 300 },
    cash: { enabled: false, amountCents: 100 },
  },
  maxDistanceKm: 25,
  updatedAt: new Date(0).toISOString(),
};
