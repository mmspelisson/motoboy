import { randomToken } from '../../lib/token';
import type { PixCharge, PixGateway } from '../types';

/** Gera um "Pix copia e cola" fictício. O pagamento é confirmado pela rota de desenvolvimento /api/dev. */
export class MockPixGateway implements PixGateway {
  async createCharge(input: { reference: string; amountCents: number; expiresInSeconds: number }): Promise<PixCharge> {
    const txid = `MOCK${randomToken(12).replace(/[^A-Za-z0-9]/g, '')}`.slice(0, 26);
    const amount = (input.amountCents / 100).toFixed(2);
    const copyPaste =
      `00020126580014br.gov.bcb.pix0136${txid}` +
      `520400005303986540${amount.length}${amount}5802BR5915ENTREGA EXPRESS6008CASCAVEL` +
      `62${String(txid.length + 4).padStart(2, '0')}05${String(txid.length).padStart(2, '0')}${txid}6304MOCK`;
    return { txid, copyPaste, expiresAt: new Date(Date.now() + input.expiresInSeconds * 1000).toISOString() };
  }

  async refund(txid: string, amountCents: number) {
    console.info(`[pix:mock] estorno de ${amountCents} centavos do txid ${txid}`);
  }
}
