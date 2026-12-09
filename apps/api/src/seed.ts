import { calculatePrice, DEFAULT_TARIFF, type Order, type OrderStatus } from '@ee/shared';
import { randomUUID } from 'node:crypto';
import { randomToken } from './lib/token';
import type { OrderRepository } from './repositories/order-repository';

/** Pedidos fictícios para o painel não abrir vazio em desenvolvimento. */
export async function seedDemo(repo: OrderRepository) {
  const rows: [string, string, string, string, string, number, 'pix' | 'cash', OrderStatus, number, string?][] = [
    ['Farmácia Central', '45999123456', 'Rua Paraná, 2140', 'Rua Vitória, 2580', 'Seu Antônio', 5.0, 'pix', 'delivered', 190],
    ['Contabilidade Alfa', '4530382290', 'Rua Sete de Setembro, 2775', 'Rua Erechim, 910', 'Setor fiscal', 3.9, 'pix', 'delivered', 150],
    ['Mariana Souza', '45991234400', 'Rua Fortaleza, 1201', 'Av. Carlos Gomes, 3200', 'João P.', 4.5, 'pix', 'pix_expired', 120],
    ['Padaria Trigo Bom', '45995550192', 'Rua Cuiabá, 640', 'Rua Antônio Alves Massaneiro, 120', 'Rosa F.', 6.3, 'cash', 'delivered', 95],
    ['Ótica Visão', '45996447781', 'Av. Brasil, 4012', 'Rua Manaus, 1550', 'Marta K.', 7.8, 'pix', 'foody_error', 40, 'Foody recusou: endereço de entrega não localizado'],
    ['Studio Bella', '45998761020', 'Av. Brasil, 5500', 'Rua Paraná, 4200', 'Bia S.', 2.1, 'cash', 'canceled', 70],
  ];
  for (const [name, phone, a, b, rec, km, method, status, minutesAgo, err] of rows) {
    const created = new Date(Date.now() - minutesAgo * 60_000);
    const [aStreet = a, aNum = 'S/N'] = a.split(', ');
    const [bStreet = b, bNum = 'S/N'] = b.split(', ');
    const price = calculatePrice(DEFAULT_TARIFF, { distanceKm: km, cash: method === 'cash' });
    if (!price.ok) continue;
    const at = (m: number) => new Date(created.getTime() + m * 60_000).toISOString();
    const order: Order = {
      id: randomUUID(),
      number: await repo.nextNumber(),
      publicToken: randomToken(18),
      createdAt: created.toISOString(),
      customerPhone: phone,
      draft: {
        pickup: { name, phone, street: aStreet, number: aNum },
        dropoff: { recipientName: rec, recipientPhone: '45990000000', street: bStreet, number: bNum },
        returnToPickup: false,
        schedule: { mode: 'now' },
        itemKind: 'document',
      },
      distanceKm: km,
      dropoffNeighborhood: ['Centro', 'Neva', 'Country', 'Cancelli', 'Coqueiral'][Math.floor(km) % 5],
      price: price.price,
      payment:
        method === 'pix'
          ? {
              method: 'pix',
              status: status === 'pix_expired' ? 'expired' : 'paid',
              txid: `SEED${randomToken(8)}`,
              copyPaste: '',
              expiresAt: at(10),
              ...(status === 'pix_expired' ? {} : { paidAt: at(1) }),
            }
          : { method: 'cash', payer: 'pickup' },
      status,
      lastError: err,
      foodyId: ['delivered'].includes(status) ? `FD-${98000 + minutesAgo}` : undefined,
      courier: status === 'delivered' ? { name: 'Carlos R.', vehicle: 'Honda CG 160', plate: 'BRA2E19' } : undefined,
      events: [{ at: at(0), type: 'created' }],
    };
    if (method === 'pix') order.events.push({ at: at(0), type: 'awaiting_payment' });
    if (status === 'pix_expired') order.events.push({ at: at(10), type: 'pix_expired' });
    else {
      if (method === 'pix') order.events.push({ at: at(1), type: 'paid' });
      if (status === 'foody_error') order.events.push({ at: at(1), type: 'foody_error', note: err });
      if (status === 'canceled') order.events.push({ at: at(4), type: 'canceled' });
      if (status === 'delivered')
        order.events.push(
          { at: at(2), type: 'dispatching' },
          { at: at(6), type: 'to_pickup' },
          { at: at(14), type: 'delivering' },
          { at: at(31), type: 'delivered' },
        );
    }
    await repo.insert(order);
  }
}
