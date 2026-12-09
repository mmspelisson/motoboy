import type { ApiErrorBody, CustomerSession, OrderDraftInput, PaymentInput, PublicOrder, Quote } from '@ee/shared';
import { getSessionToken } from './session';

const BASE = import.meta.env.VITE_API_URL ?? '';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: ApiErrorBody,
  ) {
    super(body.message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set('Content-Type', 'application/json');
  const session = getSessionToken();
  if (session) headers.set('X-Session', session);

  let res: Response;
  try {
    res = await fetch(BASE + path, { ...init, headers });
  } catch {
    throw new ApiError(0, { error: 'offline', message: 'Sem conexão. Confira a internet e tente de novo.' });
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, data ?? { error: 'http', message: 'Algo deu errado. Tente de novo.' });
  }
  return data as T;
}

const post = <T>(path: string, body: unknown) => request<T>(path, { method: 'POST', body: JSON.stringify(body) });

export const api = {
  session: () => request<CustomerSession>('/api/session'),
  quote: (draft: OrderDraftInput) => post<Quote>('/api/quotes', { draft }),
  placeOrder: (quoteId: string, payment: PaymentInput) => post<PublicOrder>('/api/orders', { quoteId, payment }),
  order: (token: string) => request<PublicOrder>(`/api/orders/${token}`),
  orderStreamUrl: (token: string) => `${BASE}/api/orders/${token}/stream`,
  /** Só existe com a API em modo simulado. */
  devPay: (token: string) => post<{ ok: true }>(`/api/dev/orders/${token}/pay`, {}),
};
