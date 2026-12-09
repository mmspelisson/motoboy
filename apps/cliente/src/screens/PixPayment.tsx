import { formatBRL, type PublicOrder } from '@ee/shared';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { AppBar } from '../components/AppBar';
import { Spinner } from '../components/Spinner';
import { mmss, useCountdown } from '../hooks/useCountdown';
import { api } from '../lib/api';

/** Tela do Pix. Muda sozinha para o acompanhamento quando o webhook do banco confirma. */
export function PixPayment({ order }: { order: PublicOrder }) {
  const pay = order.payment.method === 'pix' ? order.payment : undefined;
  const [qr, setQr] = useState('');
  const [copied, setCopied] = useState(false);
  const left = useCountdown(pay?.expiresAt);

  useEffect(() => {
    if (pay?.copyPaste) void QRCode.toString(pay.copyPaste, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' }).then(setQr);
  }, [pay?.copyPaste]);

  async function copy() {
    if (!pay?.copyPaste) return;
    try {
      await navigator.clipboard.writeText(pay.copyPaste);
    } catch {
      (document.getElementById('pixCode') as HTMLInputElement | null)?.select();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <>
      <AppBar title={`Pedido #${order.number}`} subtitle="Pagamento" />
      <div className="app-body center">
        <h2>Pague {formatBRL(order.totalCents)} com Pix</h2>
        <p className="sub">Escaneie o código no app do seu banco ou copie o Pix copia e cola.</p>
        <div className="qr" role="img" aria-label="QR Code do Pix" dangerouslySetInnerHTML={{ __html: qr }} />
        <p className="timer">
          {left > 0 ? <>O código expira em <b className="num">{mmss(left)}</b></> : 'Código expirado'}
        </p>
        <div className="copy">
          <input id="pixCode" readOnly value={pay?.copyPaste ?? ''} aria-label="Pix copia e cola" onFocus={(e) => e.target.select()} />
          <button type="button" onClick={() => void copy()}>{copied ? 'Copiado' : 'Copiar'}</button>
        </div>
        <div className="waiting" role="status"><Spinner />Aguardando confirmação do banco</div>
      </div>
      {import.meta.env.DEV && (
        <footer className="app-foot">
          <button className="btn btn-pix" type="button" onClick={() => void api.devPay(order.token)}>
            Simular pagamento aprovado
          </button>
          <p className="sim">Só aparece em desenvolvimento. Em produção a tela muda sozinha quando o Pix cai.</p>
        </footer>
      )}
    </>
  );
}
