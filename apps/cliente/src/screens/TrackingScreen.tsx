import { CUSTOMER_STEPS, customerStepIndex, formatBRL, formatTime, type PublicOrder } from '@ee/shared';
import { AppBar } from '../components/AppBar';
import { RouteCard } from '../components/RouteCard';
import { FullScreenMessage, Spinner } from '../components/Spinner';
import { useLiveOrder } from '../hooks/useLiveOrder';
import { navigate } from '../lib/router';
import { PixPayment } from './PixPayment';
import { TrackingMap } from '../components/TrackingMap';

export function TrackingScreen({ token }: { token: string }) {
  const { order, error } = useLiveOrder(token);

  if (error && !order)
    return (
      <>
        <AppBar subtitle="Acompanhe sua entrega" />
        <FullScreenMessage title="Pedido não encontrado" text={error} />
      </>
    );
  if (!order)
    return (
      <>
        <AppBar subtitle="Acompanhe sua entrega" />
        <div className="center-msg"><Spinner /></div>
      </>
    );

  if (order.status === 'awaiting_payment') return <PixPayment order={order} />;

  if (order.status === 'pix_expired' || order.status === 'canceled')
    return (
      <>
        <AppBar title={`Pedido #${order.number}`} subtitle={order.status === 'canceled' ? 'Cancelado' : 'Pix vencido'} />
        <FullScreenMessage
          title={order.status === 'canceled' ? 'Pedido cancelado' : 'O Pix venceu'}
          text={
            order.status === 'canceled'
              ? order.payment.method === 'pix' && order.payment.status === 'refunded'
                ? 'O valor pago será devolvido pelo Pix.'
                : 'Se precisar, faça um novo pedido.'
              : 'O pagamento não foi identificado a tempo. Faça um novo pedido quando quiser.'
          }
        >
          <button className="btn" type="button" onClick={() => navigate('/')}>Fazer novo pedido</button>
        </FullScreenMessage>
      </>
    );

  return <Tracking order={order} />;
}

function Tracking({ order }: { order: PublicOrder }) {
  // "foody_error" é tratado pela equipe; para o cliente, o pedido continua "procurando motoboy".
  const step = Math.max(0, customerStepIndex(order.status));
  const delivered = order.status === 'delivered';
  const at = (type: string) => order.events.findLast((e) => e.type === type)?.at;

  const subtitle = delivered
    ? 'Entrega concluída'
    : order.status === 'delivering'
      ? 'A caminho do destino'
      : order.status === 'to_pickup'
        ? `${order.courier?.name ?? 'O motoboy'} está indo buscar`
        : 'Acompanhe sua entrega';

  return (
    <>
      <AppBar title={`Pedido #${order.number}`} subtitle={subtitle} />
      <TrackingMap step={step} delivered={delivered} deliveredAt={at('delivered')} />

      {order.courier && (
        <div className="boy">
          <div className="face" aria-hidden="true">{initials(order.courier.name)}</div>
          <div>
            <b>{order.courier.name}</b>
            {order.courier.vehicle && <small>{order.courier.vehicle}</small>}
          </div>
          {order.courier.plate && <span className="plate">{order.courier.plate}</span>}
        </div>
      )}

      <div className="app-body">
        <div className="paid">
          <span className="dot" />
          <span>{paymentText(order)}</span>
        </div>
        <ol className="track">
          {CUSTOMER_STEPS.map((s, i) => {
            const done = i < step || delivered;
            const when = at(s.status);
            return (
              <li key={s.status} className={done ? 'done' : i === step ? 'now' : ''} aria-current={i === step && !delivered ? 'step' : undefined}>
                {s.label}
                {when && (done || i === step) && <small>{formatTime(when)}</small>}
              </li>
            );
          })}
        </ol>
        <RouteCard
          from={{ title: order.pickup.name, ...order.pickup }}
          to={{ title: order.dropoff.recipientName, ...order.dropoff }}
        />
      </div>
      {delivered && (
        <footer className="app-foot">
          <button className="btn ghost" type="button" onClick={() => navigate('/')}>Fazer outro pedido</button>
        </footer>
      )}
    </>
  );
}

function paymentText(o: PublicOrder) {
  if (o.payment.method === 'pix') return `Pix de ${formatBRL(o.totalCents)} confirmado`;
  const who = o.payment.payer === 'pickup' ? 'na coleta' : 'na entrega';
  const change = o.payment.changeForCents ? `, troco para ${formatBRL(o.payment.changeForCents)}` : '';
  return `Pagamento em dinheiro, ${formatBRL(o.totalCents)} ${who}${change}`;
}

const initials = (name: string) =>
  name.split(/\s+/).map((p) => p[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
