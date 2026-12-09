import { EVENT_LABEL, ITEM_KIND_LABEL, formatBRL, formatDateTime, formatKm, formatPhone, formatTime, type Order } from '@ee/shared';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { paymentDetail, paymentLabel } from './format';
import { StatusBadge } from './StatusBadge';
import { useToast } from './Toast';

interface Props {
  order?: Order;
  onChange: (o: Order) => void;
}

export function OrderDetail({ order: o, onChange }: Props) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [fixing, setFixing] = useState(false);
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');

  useEffect(() => {
    setFixing(false);
    setStreet(o?.draft.dropoff.street ?? '');
    setNumber(o?.draft.dropoff.number ?? '');
  }, [o?.id, o?.draft.dropoff.street, o?.draft.dropoff.number]);

  if (!o) return <aside className="card detail"><p className="empty">Selecione um pedido.</p></aside>;

  const canCancel = ['awaiting_payment', 'dispatching', 'foody_error', 'pix_expired'].includes(o.status);
  const pixPaid = o.payment.method === 'pix' && o.payment.status === 'paid';
  const { pickup, dropoff } = o.draft;

  async function run(action: () => Promise<Order>, ok: string) {
    setBusy(true);
    try {
      onChange(await action());
      toast(ok);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Falha na ação');
    } finally {
      setBusy(false);
    }
  }

  const cancel = () => {
    if (!confirm(`Cancelar o pedido #${o.number}${pixPaid ? ' e estornar o Pix' : ''}?`)) return;
    void run(() => api.cancel(o.id), `Pedido #${o.number} cancelado${pixPaid ? ', estorno do Pix solicitado' : ''}`);
  };
  const retry = () => void run(() => api.retry(o.id, { street, number }), `Pedido #${o.number} reenviado ao Foody`);

  return (
    <aside className="card detail" aria-live="polite">
      <h2>Pedido #{o.number}</h2>
      <p className="meta">{pickup.name} · {formatTime(o.createdAt)} · <StatusBadge status={o.status} /></p>

      {o.lastError && o.status === 'foody_error' && <p className="alert-box">{o.lastError}</p>}

      <div className="addr">
        <p><span className="pin a">A</span><span>{pickup.street}, {pickup.number}{pickup.complement ? `, ${pickup.complement}` : ''}</span></p>
        <p>
          <span className="pin b">B</span>
          <span>
            {dropoff.street}, {dropoff.number}{dropoff.complement ? `, ${dropoff.complement}` : ''}
            <br /><span className="muted">Recebe: {dropoff.recipientName} · {formatPhone(dropoff.recipientPhone)}</span>
          </span>
        </p>
      </div>

      <dl className="kv">
        <dt>Distância</dt><dd className="num">{formatKm(o.distanceKm)}</dd>
        <dt>Valor</dt><dd className="num"><b>{formatBRL(o.price.totalCents)}</b></dd>
        <dt>Pagamento</dt><dd>{paymentLabel(o)}, {paymentDetail(o)}</dd>
        <dt>Item</dt><dd>{ITEM_KIND_LABEL[o.draft.itemKind]}{o.draft.details ? ` · ${o.draft.details}` : ''}</dd>
        {o.draft.returnToPickup && (<><dt>Retorno</dt><dd>Sim, voltar à coleta</dd></>)}
        {o.draft.schedule.mode === 'scheduled' && (<><dt>Entregar até</dt><dd>{formatDateTime(o.draft.schedule.deliverBy)}</dd></>)}
        <dt>Motoboy</dt><dd>{o.courier?.name ?? '–'}</dd>
        <dt>Nº no Foody</dt><dd className="num">{o.foodyId ?? '–'}</dd>
      </dl>
      {o.draft.notes && <p className="notes"><b>Obs.:</b> {o.draft.notes}</p>}

      <ol className="tl">
        {o.events.map((e, i) => (
          <li key={i} className={e.type === 'foody_error' || e.type === 'pix_expired' || e.type === 'canceled' ? 'err' : 'd'}>
            {EVENT_LABEL[e.type]}
            {e.note && e.type !== 'foody_error' && <span className="muted"> · {e.note}</span>}
            <time>{formatTime(e.at)}</time>
          </li>
        ))}
      </ol>

      <div className="actions">
        {o.status === 'foody_error' &&
          (fixing ? (
            <div className="fix">
              <div className="fix-row">
                <input aria-label="Rua de entrega" value={street} onChange={(e) => setStreet(e.target.value)} />
                <input aria-label="Número" value={number} onChange={(e) => setNumber(e.target.value)} />
              </div>
              <button className="btn" type="button" disabled={busy} onClick={retry}>Reenviar ao Foody</button>
            </div>
          ) : (
            <button className="btn" type="button" onClick={() => setFixing(true)}>Corrigir endereço e reenviar ao Foody</button>
          ))}
        <a className="btn ghost" href={`https://wa.me/55${o.customerPhone}`} target="_blank" rel="noreferrer">
          Abrir conversa no WhatsApp
        </a>
        {canCancel && (
          <button className="btn danger" type="button" disabled={busy} onClick={cancel}>
            Cancelar pedido{pixPaid ? ' e estornar Pix' : ''}
          </button>
        )}
      </div>
    </aside>
  );
}
