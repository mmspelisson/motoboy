import type { ApiErrorBody, Order, TariffRecord, TariffTable } from '@ee/shared';
import { getAccessKey } from './auth';

const BASE = import.meta.env.VITE_API_URL ?? '';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: ApiErrorBody,
  ) {
    super(body.message);
  }
}

async function request<T>(path: string, init: RequestInit = {}, key = getAccessKey()): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set('Content-Type', 'application/json');
  if (key) headers.set('Authorization', `Bearer ${key}`);
  let res: Response;
  try {
    res = await fetch(`${BASE}/api/admin${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, { error: 'offline', message: 'Sem conexão com o servidor.' });
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data ?? { error: 'http', message: `Erro ${res.status}` });
  return data as T;
}

const send = <T>(method: string, path: string, body?: unknown) =>
  request<T>(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });

export const api = {
  checkKey: (key: string) => request<{ ok: true }>('/auth', {}, key),
  orders: (days = 1) => request<Order[]>(`/orders?days=${days}`),
  streamUrl: () => `${BASE}/api/admin/stream?key=${encodeURIComponent(getAccessKey() ?? '')}`,
  cancel: (id: string) => send<Order>('POST', `/orders/${id}/cancel`, {}),
  retry: (id: string, dropoff?: { street?: string; number?: string; complement?: string }) =>
    send<Order>('POST', `/orders/${id}/retry`, { dropoff }),
  tariff: () => request<TariffRecord>('/tariff'),
  saveTariff: (t: TariffTable) => send<TariffRecord>('PUT', '/tariff', t),
};
