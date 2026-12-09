import { formatBRL, formatDateTime, formatKm, parseBRL, type CashPayer, type PaymentMethod, type PublicOrder, type Quote } from '@ee/shared';
import { useState } from 'react';
import { AppBar } from '../components/AppBar';
import { ChipGroup } from '../components/ChipGroup';
import { RouteCard } from '../components/RouteCard';
import { Spinner } from '../components/Spinner';
import { TextField } from '../components/TextField';
import { api, ApiError } from '../lib/api';
import type { FormValues } from '../lib/form';

interface Props {
  values: FormValues;
  quote: Quote;
  onEdit: () => void;
  onExpired: () => void;
  onPlaced: (o: PublicOrder) => void;
}

const PAYERS = [
  { value: 'pickup', label: 'Na coleta (A)' },
  { value: 'dropoff', label: 'Na entrega (B)' },
] as const;

export function SummaryScreen({ values: v, quote, onEdit, onExpired, onPlaced }: Props) {
  const [method, setMethod] = useState<PaymentMethod>('pix');
  const [change, setChange] = useState('');
  const [payer, setPayer] = useState<CashPayer>('pickup');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const price = quote.prices[method];
  const cashExtra = quote.prices.cash.totalCents - quote.prices.pix.totalCents;
  const extras = [
    v.returnToPickup && 'Com retorno ao ponto de coleta',
    v.when === 'scheduled' && v.deliverBy && `Entregar até ${formatDateTime(new Date(v.deliverBy).toISOString())}`,
  ].filter(Boolean);

  async function confirm() {
    setMessage('');
    let changeForCents: number | undefined;
    if (method === 'cash' && change.trim()) {
      const c = parseBRL(change);
      if (c === null || c < price.totalCents) return setMessage(`O troco precisa ser para mais de ${formatBRL(price.totalCents)}.`);
      changeForCents = c;
    }
    setBusy(true);
    try {
      const order = await api.placeOrder(quote.id, method === 'pix' ? { method } : { method, payer, changeForCents });
      onPlaced(order);
    } catch (e) {
      if (e instanceof ApiError && e.body.error === 'quote_expired') return onExpired();
      setMessage(e instanceof Error ? e.message : 'Não foi possível criar o pedido.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <AppBar
        subtitle="Resumo do pedido"
        action={<button className="back" type="button" onClick={onEdit}>Editar</button>}
      />
      <div className="app-body">
        <RouteCard
          from={{ title: v.pickupName, street: v.pickupStreet, number: v.pickupNumber, complement: v.pickupComplement }}
          to={{ title: v.recipientName, street: v.dropoffStreet, number: v.dropoffNumber, complement: v.dropoffComplement }}
        />
        {extras.length > 0 && <p className="extra">{extras.join('. ')}.</p>}

        <div className="price">
          <div>
            <small>Valor da entrega</small>
            <span className="v num">{formatBRL(price.totalCents)}</span>
          </div>
          <div className="price-meta">
            <small>{formatKm(quote.distanceKm)} de percurso</small>
            <small>Tempo estimado: {quote.etaMinutes[0]} a {quote.etaMinutes[1]} min</small>
          </div>
        </div>

        <h2 className="h-pay">Como você quer pagar?</h2>
        <div className="pay" role="radiogroup" aria-label="Forma de pagamento">
          <button type="button" className="payopt" role="radio" aria-checked={method === 'pix'} onClick={() => setMethod('pix')}>
            <span className="ic ic-pix" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24"><path d="M12 2.5 21.5 12 12 21.5 2.5 12z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" /><path d="M8 12h8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
            </span>
            <span><b>Pix</b><small>Aprovação na hora, o motoboy sai assim que o pagamento cair</small></span>
          </button>
          <button type="button" className="payopt" role="radio" aria-checked={method === 'cash'} onClick={() => setMethod('cash')}>
            <span className="ic ic-cash" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24"><rect x="2.5" y="6" width="19" height="12" rx="2" fill="none" stroke="currentColor" strokeWidth="2.2" /><circle cx="12" cy="12" r="2.6" fill="none" stroke="currentColor" strokeWidth="2.2" /></svg>
            </span>
            <span>
              <b>Dinheiro</b>
              <small>Pague ao motoboy na coleta ou na entrega{cashExtra > 0 ? ` (+${formatBRL(cashExtra)})` : ''}</small>
            </span>
          </button>
        </div>

        {method === 'cash' && (
          <div className="cash">
            <TextField id="troco" label="Troco para quanto? (deixe em branco se não precisar)" inputMode="decimal" placeholder="Ex.: 50,00" value={change} onChange={setChange} />
            <p className="label">Quem paga o motoboy?</p>
            <ChipGroup label="Quem paga o motoboy" options={PAYERS} value={payer} onChange={setPayer} />
          </div>
        )}

        <details className="breakdown">
          <summary>Como o valor foi calculado</summary>
          {price.lines.map((l) => (
            <p key={l.label}><span>{l.label}</span><span className="num">{formatBRL(l.amountCents)}</span></p>
          ))}
        </details>
      </div>
      <footer className="app-foot">
        {message && <p className="msg" role="alert">{message}</p>}
        <button className="btn" type="button" onClick={() => void confirm()} disabled={busy}>
          {busy ? <><Spinner /> Enviando…</> : method === 'pix' ? 'Pagar com Pix' : 'Confirmar pedido'}
        </button>
      </footer>
    </>
  );
}
