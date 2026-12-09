import type { WhatsAppClient } from '../types';

export class MockWhatsAppClient implements WhatsAppClient {
  async sendText(toPhone: string, text: string) {
    console.info(`[whatsapp:mock] → ${toPhone}\n${text.replace(/^/gm, '   ')}`);
  }
}
