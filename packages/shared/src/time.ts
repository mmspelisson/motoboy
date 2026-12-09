export const BUSINESS_TIME_ZONE = 'America/Sao_Paulo';

/** Minutos desde a meia-noite no fuso da operação, independentemente do fuso do servidor. */
export function minutesOfDay(date: Date, timeZone = BUSINESS_TIME_ZONE): number {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(date);
  const h = Number(parts.find((p) => p.type === 'hour')?.value ?? 0);
  const m = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
  return h * 60 + m;
}

const toMinutes = (hhmm: string) => {
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** Faixa "22:00"–"06:00" atravessa a meia-noite; "13:00"–"15:00" não. */
export function isWithinWindow(date: Date, start: string, end: string, timeZone = BUSINESS_TIME_ZONE): boolean {
  const now = minutesOfDay(date, timeZone);
  const s = toMinutes(start);
  const e = toMinutes(end);
  if (s === e) return false;
  return s < e ? now >= s && now < e : now >= s || now < e;
}

export function formatTime(iso: string, timeZone = BUSINESS_TIME_ZONE): string {
  return new Date(iso).toLocaleTimeString('pt-BR', { timeZone, hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(iso: string, timeZone = BUSINESS_TIME_ZONE): string {
  return new Date(iso).toLocaleString('pt-BR', { timeZone, dateStyle: 'short', timeStyle: 'short' });
}
