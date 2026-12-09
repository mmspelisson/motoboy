import { ORDER_STATUS, type Order } from '@ee/shared';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useToast } from '../components/Toast';
import { api, ApiError } from '../lib/api';
import { clearAccessKey } from '../lib/auth';

/** Lista de pedidos de hoje, atualizada em tempo real pelo stream da API (alimentado pelos webhooks). */
export function useLiveOrders(onUnauthorized: () => void) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const toast = useToast();
  const known = useRef(new Set<string>());

  const upsert = useCallback((o: Order) => {
    setOrders((list) => {
      const i = list.findIndex((x) => x.id === o.id);
      if (i === -1) return [o, ...list];
      const next = list.slice();
      next[i] = o;
      return next;
    });
  }, []);

  const reload = useCallback(async () => {
    try {
      const list = await api.orders();
      list.forEach((o) => known.current.add(o.id));
      setOrders(list);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        clearAccessKey();
        onUnauthorized();
      } else toast(e instanceof Error ? e.message : 'Falha ao carregar pedidos');
    } finally {
      setLoading(false);
    }
  }, [onUnauthorized, toast]);

  useEffect(() => {
    void reload();
    const es = new EventSource(api.streamUrl());
    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);
    es.addEventListener('order', (ev) => {
      const o = JSON.parse((ev as MessageEvent<string>).data) as Order;
      if (!known.current.has(o.id)) {
        known.current.add(o.id);
        toast(`Novo pedido #${o.number} recebido pelo PWA`);
      } else if (o.status === 'foody_error') toast(`Pedido #${o.number}: ${ORDER_STATUS.foody_error.label}`);
      upsert(o);
    });
    return () => es.close();
  }, [reload, toast, upsert]);

  const activeCount = useMemo(
    () => orders.filter((o) => ['payment', 'active'].includes(ORDER_STATUS[o.status].group)).length,
    [orders],
  );

  return { orders, loading, connected, activeCount, upsert, reload };
}

export type LiveOrders = ReturnType<typeof useLiveOrders>;
