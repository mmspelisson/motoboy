import { formatBRL, type Order } from '@ee/shared';

export function paymentDetail(o: Order): string {
  if (o.payment.method === 'pix') {
    return { pending: 'pendente', paid: 'confirmado', expired: 'não pago', refunded: 'estornado' }[o.payment.status];
  }
  if (o.status === 'delivered') return 'recebido pelo motoboy';
  if (o.status === 'canceled') return '–';
  const who = o.payment.payer === 'pickup' ? 'na coleta' : 'na entrega';
  return o.payment.changeForCents ? `${who}, troco p/ ${formatBRL(o.payment.changeForCents)}` : `${who}, sem troco`;
}

export const paymentLabel = (o: Order) => (o.payment.method === 'pix' ? 'Pix' : 'Dinheiro');
