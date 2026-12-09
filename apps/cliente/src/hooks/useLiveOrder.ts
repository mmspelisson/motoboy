import type { PublicOrder } from '@ee/shared';
import { useEffect, useState } from 'react';
import { api, ApiError } from '../lib/api';

/**
 * Pedido em tempo real: carrega uma vez e depois escuta o stream (SSE) da API.
 * Se o stream cair, o EventSource reconecta sozinho; ao voltar para a aba, recarrega.
 */
export function useLiveOrder(token: string) {
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () =>
      api
        .order(token)
        .then((o) => alive && setOrder(o))
        .catch((e: unknown) => alive && setError(e instanceof ApiError ? e.message : 'Não foi possível carregar o pedido.'));
    void load();

    const es = new EventSource(api.orderStreamUrl(token));
    es.addEventListener('order', (ev) => alive && setOrder(JSON.parse((ev as MessageEvent<string>).data) as PublicOrder));
    const onVisible = () => document.visibilityState === 'visible' && void load();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      alive = false;
      es.close();
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [token]);

  return { order, error };
}
