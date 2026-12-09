import { formatBRL, formatKm, formatPhone, formatTime, type Order } from '@ee/shared';
import { paymentDetail, paymentLabel } from './format';
import { StatusBadge } from './StatusBadge';

interface Props {
  orders: Order[];
  selectedId?: string;
  onSelect: (id: string) => void;
}

export function OrdersTable({ orders, selectedId, onSelect }: Props) {
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            <th>Pedido</th><th>Cliente</th><th>Entrega</th><th>Pagamento</th><th className="r">Valor</th><th>Status</th><th>Motoboy</th>
          </tr>
        </thead>
        <tbody>
          {orders.length === 0 && (
            <tr><td colSpan={7} className="empty">Nenhum pedido neste filtro.</td></tr>
          )}
          {orders.map((o) => (
            <tr
              key={o.id}
              className={o.id === selectedId ? 'sel' : ''}
              tabIndex={0}
              aria-selected={o.id === selectedId}
              onClick={() => onSelect(o.id)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect(o.id))}
            >
              <td className="num"><b>#{o.number}</b><span className="sub">{formatTime(o.createdAt)}</span></td>
              <td>{o.draft.pickup.name}<span className="sub">{formatPhone(o.customerPhone)}</span></td>
              <td>{o.dropoffNeighborhood ?? o.draft.dropoff.street}<span className="sub">{formatKm(o.distanceKm)}</span></td>
              <td>{paymentLabel(o)}<span className="sub">{paymentDetail(o)}</span></td>
              <td className="r num">{formatBRL(o.price.totalCents)}</td>
              <td><StatusBadge status={o.status} /></td>
              <td>{o.courier?.name ?? <span className="sub">–</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
