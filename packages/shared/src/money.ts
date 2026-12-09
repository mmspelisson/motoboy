import type { Cents } from './types';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const dec1 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** 1350 -> "R$ 13,50" */
export const formatBRL = (cents: Cents): string => brl.format(cents / 100).replace(/ /g, ' ');

/** "13,50" | "R$ 1.013,5" | "13.5" -> centavos. Retorna null se não for um número. */
export function parseBRL(input: string): Cents | null {
  let s = input.replace(/[^\d,.-]/g, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n * 100) : null;
}

/** 1350 -> "13,50" (para preencher inputs) */
export const centsToInput = (cents: Cents): string => (cents / 100).toFixed(2).replace('.', ',');

export const formatKm = (km: number): string => `${dec1.format(km)} km`;

/** "45999123456" -> "(45) 99912-3456" */
export function formatPhone(digits: string): string {
  const d = digits.replace(/\D/g, '');
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return digits;
}
