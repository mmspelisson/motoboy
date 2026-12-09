import type { OrderDraft, Quote } from '@ee/shared';

export interface StoredQuote {
  quote: Quote;
  draft: OrderDraft;
  customerPhone: string;
  dropoffNeighborhood?: string;
}

/** Orçamentos válidos por alguns minutos. O valor cobrado é sempre o do orçamento, nunca o enviado pelo navegador. */
export class QuoteStore {
  private readonly quotes = new Map<string, StoredQuote>();

  save(q: StoredQuote) {
    this.purge();
    this.quotes.set(q.quote.id, q);
  }

  /** Lê e remove (um orçamento vira, no máximo, um pedido). */
  take(id: string): StoredQuote | null {
    const q = this.quotes.get(id);
    this.quotes.delete(id);
    if (!q || new Date(q.quote.expiresAt) < new Date()) return null;
    return q;
  }

  private purge() {
    const now = new Date();
    for (const [id, q] of this.quotes) if (new Date(q.quote.expiresAt) < now) this.quotes.delete(id);
  }
}
