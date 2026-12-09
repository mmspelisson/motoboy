import type { Order, PublicOrder } from '@ee/shared';

/** Recorta o pedido para o cliente: sem telefone de terceiros, IDs internos ou erros técnicos. */
export function toPublicOrder(o: Order): PublicOrder {
  const { pickup, dropoff } = o.draft;
  return {
    token: o.publicToken,
    number: o.number,
    status: o.status,
    createdAt: o.createdAt,
    pickup: { name: pickup.name, street: pickup.street, number: pickup.number, complement: pickup.complement },
    dropoff: { recipientName: dropoff.recipientName, street: dropoff.street, number: dropoff.number, complement: dropoff.complement },
    returnToPickup: o.draft.returnToPickup,
    distanceKm: o.distanceKm,
    totalCents: o.price.totalCents,
    payment:
      o.payment.method === 'pix'
        ? {
            method: 'pix',
            status: o.payment.status,
            ...(o.payment.status === 'pending' ? { copyPaste: o.payment.copyPaste, expiresAt: o.payment.expiresAt } : {}),
          }
        : { method: 'cash', payer: o.payment.payer, changeForCents: o.payment.changeForCents },
    courier: o.courier && { name: o.courier.name, vehicle: o.courier.vehicle, plate: o.courier.plate },
    events: o.events.filter((e) => e.type !== 'foody_error' && e.type !== 'resent').map(({ at, type }) => ({ at, type })),
  };
}
