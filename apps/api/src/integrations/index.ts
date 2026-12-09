import type { Config } from '../config';
import { MockFoodyClient } from './mock/mock-foody';
import { MockGeoProvider } from './mock/mock-geo';
import { MockPixGateway } from './mock/mock-pix';
import { MockWhatsAppClient } from './mock/mock-whatsapp';
import type { Integrations, MockHooks } from './types';

export function createIntegrations(config: Config, hooks: () => MockHooks): Integrations {
  if (config.integrations === 'live') {
    // Ver integrations/live/README.md. Cada provedor real entra aqui quando estiver pronto.
    throw new Error('INTEGRATIONS=live ainda não implementado. Use INTEGRATIONS=mock.');
  }
  return {
    geo: new MockGeoProvider(),
    pix: new MockPixGateway(),
    foody: new MockFoodyClient(hooks),
    whatsapp: new MockWhatsAppClient(),
  };
}

export type * from './types';
