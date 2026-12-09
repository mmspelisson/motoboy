import { ORDER_STATUS, formatBRL, type Order } from '@ee/shared';

/** Faturado = Pix confirmado + dinheiro de pedidos não cancelados/vencidos. */
export function Kpis({ orders }: { orders: Order[] }) {
  const delivered = orders.filter((o) => o.status === 'delivered').length;
  const active = orders.filter((o) => ['payment', 'active'].includes(ORDER_STATUS[o.status].group)).length;
  const alerts = orders.filter((o) => ORDER_STATUS[o.status].group === 'attention').length;
  const billable = orders.filter((o) => o.status !== 'canceled' && o.status !== 'pix_expired');
  const pix = billable
    .filter((o) => o.payment.method === 'pix' && o.payment.status === 'paid')
    .reduce((s, o) => s + o.price.totalCents, 0);
  const cash = billable.filter((o) => o.payment.method === 'cash').reduce((s, o) => s + o.price.totalCents, 0);

  return (
    <div className="kpis">
      <div className="kpi"><small>Pedidos hoje</small><b className="num">{orders.length}</b><span>{delivered} entregues</span></div>
      <div className="kpi"><small>Em andamento</small><b className="num">{active}</b><span>com motoboy ou aguardando</span></div>
      <div className="kpi"><small>Faturado hoje</small><b className="num">{formatBRL(pix + cash)}</b><span>{formatBRL(pix)} Pix · {formatBRL(cash)} dinheiro</span></div>
      <div className={`kpi ${alerts ? 'alert' : ''}`}><small>Precisam de atenção</small><b className="num">{alerts}</b><span>erro no envio ou Pix vencido</span></div>
    </div>
  );
}
