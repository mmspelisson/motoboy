import { ORDER_STATUS, type StatusGroup } from '@ee/shared';
import { useMemo, useState } from 'react';
import { Kpis } from '../components/Kpis';
import { OrderDetail } from '../components/OrderDetail';
import { OrdersTable } from '../components/OrdersTable';
import type { LiveOrders } from '../hooks/useLiveOrders';

type Filter = 'all' | StatusGroup;
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'active', label: 'Em andamento' },
  { value: 'payment', label: 'Aguardando pagamento' },
  { value: 'attention', label: 'Atenção' },
  { value: 'done', label: 'Finalizados' },
];

const today = new Date()
  .toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  .replace(/^./, (c) => c.toUpperCase());

export function OrdersPage({ orders, loading, upsert }: LiveOrders) {
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const [selectedId, setSelectedId] = useState<string>();

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter !== 'all' && ORDER_STATUS[o.status].group !== filter) return false;
      if (!term) return true;
      const hay = [o.number, o.draft.pickup.name, o.dropoffNeighborhood, o.draft.dropoff.recipientName, o.draft.dropoff.street, o.customerPhone]
        .join(' ')
        .toLowerCase();
      return hay.includes(term);
    });
  }, [orders, filter, q]);

  const selected = orders.find((o) => o.id === selectedId) ?? visible[0];

  return (
    <section aria-labelledby="h-ped">
      <div className="head">
        <div>
          <h1 id="h-ped">Acompanhamento</h1>
          <p>{today} · atualizado em tempo real</p>
        </div>
      </div>
      <Kpis orders={orders} />
      <div className="split">
        <div className="card">
          <div className="toolbar">
            <div className="chips" role="radiogroup" aria-label="Filtrar pedidos">
              {FILTERS.map((f) => (
                <button key={f.value} type="button" role="radio" className="chip" aria-checked={filter === f.value} onClick={() => setFilter(f.value)}>
                  {f.label}
                </button>
              ))}
            </div>
            <input className="search" type="search" placeholder="Buscar nº, cliente ou bairro" aria-label="Buscar pedidos" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {loading ? <p className="empty">Carregando…</p> : <OrdersTable orders={visible} selectedId={selected?.id} onSelect={setSelectedId} />}
        </div>
        <OrderDetail order={selected} onChange={upsert} />
      </div>
    </section>
  );
}
