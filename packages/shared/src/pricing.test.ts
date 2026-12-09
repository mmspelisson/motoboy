import { describe, expect, it } from 'vitest';
import { DEFAULT_TARIFF, calculatePrice } from './pricing';
import { isWithinWindow } from './time';
import { parseBRL, formatBRL } from './money';
import type { TariffTable } from './schemas';

const t: TariffTable = structuredClone(DEFAULT_TARIFF);

describe('calculatePrice', () => {
  it('base + km, arredondado para 50 centavos', () => {
    const r = calculatePrice(t, { distanceKm: 6 });
    expect(r.ok && r.price.totalCents).toBe(1700); // 6,00 + 6 × 1,80 = 16,80 -> 17,00
  });

  it('aplica o valor mínimo', () => {
    const r = calculatePrice(t, { distanceKm: 1 });
    expect(r.ok && r.price.totalCents).toBe(1000);
  });

  it('recusa fora da área atendida', () => {
    expect(calculatePrice(t, { distanceKm: 30 })).toEqual({ ok: false, reason: 'out_of_area', maxDistanceKm: 25 });
  });

  it('retorno soma 50% sobre a base', () => {
    const r = calculatePrice(t, { distanceKm: 5, returnToPickup: true }); // base 15,00 + 7,50
    expect(r.ok && r.price.totalCents).toBe(2250);
  });

  it('faixas de distância com excedente', () => {
    const bands: TariffTable = { ...t, mode: 'bands' };
    const inBand = calculatePrice(bands, { distanceKm: 4 });
    expect(inBand.ok && inBand.price.totalCents).toBe(1300);
    const above = calculatePrice(bands, { distanceKm: 14 }); // 22,00 + 2 × 2,00
    expect(above.ok && above.price.totalCents).toBe(2600);
  });

  it('taxa de dinheiro só quando ativada', () => {
    const on: TariffTable = { ...t, surcharges: { ...t.surcharges, cash: { enabled: true, amountCents: 100 } } };
    const a = calculatePrice(on, { distanceKm: 6, cash: true });
    expect(a.ok && a.price.totalCents).toBe(1800);
  });
});

describe('isWithinWindow', () => {
  const at = (h: number, m = 0) => new Date(Date.UTC(2026, 0, 10, h + 3, m)); // UTC-3
  it('janela que atravessa a meia-noite', () => {
    expect(isWithinWindow(at(23), '22:00', '06:00')).toBe(true);
    expect(isWithinWindow(at(5, 59), '22:00', '06:00')).toBe(true);
    expect(isWithinWindow(at(12), '22:00', '06:00')).toBe(false);
  });
});

describe('dinheiro', () => {
  it('converte texto em centavos', () => {
    expect(parseBRL('13,50')).toBe(1350);
    expect(parseBRL('R$ 1.013,5')).toBe(101350);
    expect(parseBRL('')).toBeNull();
    expect(formatBRL(1350)).toBe('R$ 13,50');
  });
});
