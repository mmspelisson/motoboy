import type { Address } from '@ee/shared';
import type { GeoProvider, RouteInfo } from '../types';

const NEIGHBORHOODS = ['Centro', 'Neva', 'Country', 'Cancelli', 'Santa Cruz', 'Coqueiral', 'Alto Alegre', 'Universitário'];

/** Distância determinística a partir do texto dos endereços: o mesmo par sempre dá o mesmo valor. */
export class MockGeoProvider implements GeoProvider {
  async route(from: Address, to: Address): Promise<RouteInfo> {
    const h = hash(`${from.street}${from.number}|${to.street}${to.number}`);
    const distanceKm = Math.round((1.5 + (h % 1000) / 1000 * 11) * 10) / 10;
    // Para testar a recusa por distância no PWA, use "longe" no endereço de entrega.
    const km = /longe/i.test(to.street) ? 40 : distanceKm;
    return {
      distanceKm: km,
      durationMin: Math.round(8 + km * 2.2),
      dropoffNeighborhood: NEIGHBORHOODS[h % NEIGHBORHOODS.length],
    };
  }
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
